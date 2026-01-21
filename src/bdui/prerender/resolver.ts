/**
 * Основная логика prerender для BDUI контрактов.
 */

import type {
  Contract,
  ContractResolved,
  Entry,
  JsonValue,
  PrerenderEnv,
  ResolveContext,
  TemplateNode,
  TemplateRef,
} from './types'
import { resolveCondition, resolveValue, resolveVarMapDefault } from './eval'
import { applyPatch, deepClone } from './merge'
import {
  isForeachDirective,
  isIfCtxDirective,
  isIfVariantKey,
  isTemplateRef,
  isVarMapDirective,
  PrerenderError,
} from './types'

/**
 * Основная функция prerender контракта.
 */
export function prerenderContract(
  input: Contract,
  env: PrerenderEnv,
): ContractResolved {
  const context: ResolveContext = {
    ctx: null,
    data: env.data,
    vars: env.vars,
  }

  // Обрабатываем entries
  const resolvedEntries: TemplateRef[] = []

  for (let i = 0; i < input.entries.length; i++) {
    const entry = input.entries[i]

    try {
      // Проверяем @condition
      if (entry['@condition']) {
        const condition = entry['@condition'] as string
        const conditionResult = resolveCondition(condition, context)

        if (!conditionResult) {
          // Пропускаем entry
          continue
        }
      }

      // Клонируем шаблон
      const templateName = entry.template_name
      const template = input.templates[templateName]

      if (!template) {
        throw new PrerenderError(`Template not found: ${templateName}`, {
          entryIndex: i,
          templateName,
        })
      }

      let resolvedTemplate = deepClone(template)

      // Применяем overrides из entry
      const overrides = extractOverrides(entry)

      if (Object.keys(overrides).length > 0) {
        resolvedTemplate = applyOverridesToTemplate(
          resolvedTemplate,
          overrides,
          context,
        )
      }

      // Разрешаем директивы в шаблоне
      resolvedTemplate = resolveNode(resolvedTemplate, context) as TemplateNode

      // Удаляем серверные поля
      resolvedTemplate = stripServerFields(resolvedTemplate) as TemplateNode

      // Создаем entry без @condition и overrides
      const resolvedEntry: TemplateRef = {
        template_name: templateName,
        ...(entry.id ? { id: entry.id } : {}),
      }

      resolvedEntries.push(resolvedEntry)

      // Обновляем шаблон в результате
      input.templates[templateName] = resolvedTemplate
    }
    catch (error) {
      if (error instanceof PrerenderError) {
        error.details.entryIndex = i
        throw error
      }
      throw new PrerenderError(`Error processing entry ${i}: ${String(error)}`, {
        entryIndex: i,
      })
    }
  }

  return {
    templates: input.templates,
    entries: resolvedEntries,
  }
}

/**
 * Извлекает overrides из entry (все поля кроме служебных).
 */
function extractOverrides(entry: Entry): Record<string, JsonValue> {
  const overrides: Record<string, JsonValue> = {}

  for (const [key, value] of Object.entries(entry)) {
    if (key === 'template_name' || key === 'id' || key === '@condition') {
      continue
    }
    overrides[key] = value as JsonValue
  }

  return overrides
}

/**
 * Применяет overrides к шаблону.
 * Overrides — это объект, где ключи — это id узлов в шаблоне.
 */
function applyOverridesToTemplate(
  template: TemplateNode,
  overrides: Record<string, JsonValue>,
  context: ResolveContext,
): TemplateNode {
  // Рекурсивно ищем узлы и применяем overrides
  function applyToNode(node: TemplateNode | TemplateRef): TemplateNode | TemplateRef {
    if (isTemplateRef(node)) {
      // Для TemplateRef не применяем overrides напрямую
      return node
    }

    const nodeId = node.id

    // Если есть override для этого узла
    if (nodeId && overrides[nodeId]) {
      const override = overrides[nodeId]

      // Разрешаем override
      const resolvedOverride = resolveValue(override, context)

      // Применяем как патч
      if (typeof resolvedOverride === 'object' && !Array.isArray(resolvedOverride)) {
        node = applyPatch(
          node as Record<string, JsonValue>,
          resolvedOverride as Record<string, JsonValue>,
        ) as TemplateNode
      }
    }

    // Рекурсивно обрабатываем items
    if (node.items && Array.isArray(node.items)) {
      node.items = node.items.map(item => applyToNode(item)) as (TemplateNode | TemplateRef)[]
    }

    return node
  }

  return applyToNode(template) as TemplateNode
}

/**
 * Рекурсивно разрешает директивы в узле.
 */
function resolveNode(
  node: JsonValue,
  context: ResolveContext,
): JsonValue {
  if (node === null || node === undefined) {
    return node
  }

  // Примитивы
  if (typeof node !== 'object') {
    return resolveValue(node, context)
  }

  // Массивы
  if (Array.isArray(node)) {
    return node.map(item => resolveNode(item, context))
  }

  // Объекты: проверяем директивы

  // Если объект содержит ТОЛЬКО директиву (без других полей), возвращаем результат директивы
  const keys = Object.keys(node)
  const hasOnlyDirective = keys.length === 1 && (
    isForeachDirective(node)
    || isIfCtxDirective(node)
    || isIfVariantKey(keys[0])
    || isVarMapDirective(node)
  )

  if (hasOnlyDirective) {
    // eslint-disable-next-line command/command
    // @foreach
    if (isForeachDirective(node)) {
      return resolveForeach(node['@foreach'], context)
    }

    // @if_ctx
    if (isIfCtxDirective(node)) {
      return resolveIfCtx(node['@if_ctx'], context)
    }

    // @if или @if_X
    for (const key of keys) {
      if (isIfVariantKey(key)) {
        return resolveIf(node[key] as [string, JsonValue, JsonValue?], context)
      }
    }

    // {var, map, default}
    if (isVarMapDirective(node)) {
      return resolveVarMapDefault(
        node.var,
        node.map as Record<string, JsonValue>,
        node.default,
        context,
      )
    }
  }

  // Объект с директивами И другими полями: разрешаем директивы и сливаем
  const result: Record<string, JsonValue> = {}
  let directiveResult: Record<string, JsonValue> | null = null

  // Обрабатываем директивы, которые возвращают объекты для слияния
  for (const key of keys) {
    if (key === '@foreach') {
      const foreachResult = resolveForeach(
        node['@foreach'] as [string, string, JsonValue],
        context,
      )
      if (typeof foreachResult === 'object' && !Array.isArray(foreachResult)) {
        directiveResult = foreachResult as Record<string, JsonValue>
      }
      continue
    }

    if (key === '@if_ctx') {
      const ifCtxResult = resolveIfCtx(
        node['@if_ctx'] as [string, JsonValue, JsonValue?],
        context,
      )
      if (typeof ifCtxResult === 'object' && !Array.isArray(ifCtxResult)) {
        directiveResult = ifCtxResult as Record<string, JsonValue>
      }
      continue
    }

    if (isIfVariantKey(key)) {
      const ifResult = resolveIf(
        node[key] as [string, JsonValue, JsonValue?],
        context,
      )
      if (typeof ifResult === 'object' && !Array.isArray(ifResult)) {
        directiveResult = ifResult as Record<string, JsonValue>
      }
      continue
    }

    // Обычное поле
    result[key] = resolveNode(node[key] as JsonValue, context)
  }

  // Сливаем результат директивы с остальными полями
  if (directiveResult) {
    return { ...result, ...directiveResult }
  }

  return result
}

/**
 * Разрешает директиву @if.
 */
function resolveIf(
  directive: [string, JsonValue, JsonValue?],
  context: ResolveContext,
): JsonValue {
  const [condition, thenValue, elseValue] = directive

  const conditionResult = resolveCondition(condition, context)

  if (conditionResult) {
    return resolveNode(thenValue, context)
  }
  else if (elseValue !== undefined) {
    return resolveNode(elseValue, context)
  }

  return null
}

/**
 * Разрешает директиву @if_ctx.
 */
function resolveIfCtx(
  directive: [string, JsonValue, JsonValue?],
  context: ResolveContext,
): JsonValue {
  const [sourceKey, thenValue, elseValue] = directive

  // Разрешаем sourceKey
  let sourceData: JsonValue
  try {
    if (sourceKey.startsWith('@')) {
      sourceData = resolveValue(sourceKey, context)
    }
    else {
      sourceData = context.data[sourceKey] ?? context.vars[sourceKey] ?? null
    }
  }
  catch {
    sourceData = null
  }

  // Проверяем истинность
  const isTruthy = sourceData !== null && sourceData !== undefined && sourceData !== false

  if (isTruthy) {
    // Переключаем контекст
    const newContext: ResolveContext = {
      ...context,
      ctx: typeof sourceData === 'object' && !Array.isArray(sourceData)
        ? sourceData as Record<string, JsonValue>
        : null,
    }
    return resolveNode(thenValue, newContext)
  }
  else if (elseValue !== undefined) {
    return resolveNode(elseValue, context)
  }

  return null
}

/**
 * Разрешает директиву @foreach.
 */
function resolveForeach(
  directive: [string, string, JsonValue],
  context: ResolveContext,
): JsonValue {
  const [sourceKey, targetField, itemTemplate] = directive

  // Разрешаем sourceKey
  let sourceArray: JsonValue
  try {
    if (sourceKey.startsWith('@')) {
      sourceArray = resolveValue(sourceKey, context)
    }
    else {
      sourceArray = context.data[sourceKey] ?? context.vars[sourceKey] ?? []
    }
  }
  catch {
    sourceArray = []
  }

  // Проверяем, что это массив
  if (!Array.isArray(sourceArray)) {
    throw new PrerenderError(`@foreach source is not an array: ${sourceKey}`, {
      key: sourceKey,
    })
  }

  // Для каждого элемента создаем контекст и разрешаем itemTemplate
  const resolvedItems = sourceArray.map((item) => {
    const itemContext: ResolveContext = {
      ...context,
      ctx: typeof item === 'object' && !Array.isArray(item)
        ? item as Record<string, JsonValue>
        : null,
    }
    return resolveNode(itemTemplate, itemContext)
  })

  // Возвращаем объект с targetField
  return {
    [targetField]: resolvedItems,
  }
}

/**
 * Удаляет серверные поля из узла.
 */
function stripServerFields(node: JsonValue): JsonValue {
  if (node === null || node === undefined) {
    return node
  }

  if (typeof node !== 'object') {
    return node
  }

  if (Array.isArray(node)) {
    return node.map(item => stripServerFields(item))
  }

  // Объект: удаляем ключи, начинающиеся с @, и служебные директивы
  const result: Record<string, JsonValue> = {}

  for (const [key, value] of Object.entries(node)) {
    // Пропускаем серверные ключи
    if (key.startsWith('@') || key === 'var' || key === 'map' || key === 'default') {
      continue
    }

    result[key] = stripServerFields(value as JsonValue)
  }

  return result
}
