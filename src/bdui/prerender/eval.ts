/**
 * Функции для вычисления условий и разрешения референсов в prerender.
 */

import type { JsonValue, ResolveContext } from './types'
import { PrerenderError } from './types'

/**
 * Проверяет истинность значения (truthy check).
 */
function isTruthy(value: JsonValue): boolean {
  if (value === null || value === undefined || value === false || value === 0 || value === '') {
    return false
  }
  if (Array.isArray(value) && value.length === 0) {
    return false
  }
  if (typeof value === 'object' && Object.keys(value).length === 0) {
    return false
  }
  return true
}

/**
 * Разрешает референс вида "@var" с учетом контекста, данных и переменных.
 * Приоритет: ctx -> data -> vars.
 */
export function resolveRef(ref: string, context: ResolveContext): JsonValue {
  if (!ref.startsWith('@')) {
    throw new PrerenderError(`Invalid ref format: ${ref}`, { key: ref })
  }

  const key = ref.slice(1) // Убираем @

  // 1. Текущий контекст (для foreach)
  if (context.ctx && key in context.ctx) {
    return context.ctx[key]
  }

  // 2. Mock payload данные
  if (key in context.data) {
    return context.data[key]
  }

  // 3. Серверные переменные
  if (key in context.vars) {
    return context.vars[key]
  }

  // Не найден
  throw new PrerenderError(`Unresolved ref: ${ref}`, { key: ref })
}

/**
 * Разрешает строку с интерполяцией $$@var$$.
 */
export function resolveInterpolation(value: string, context: ResolveContext): string {
  return value.replace(/\$\$@(\w+)\$\$/g, (_, refName) => {
    const ref = `@${refName}`
    try {
      const resolved = resolveRef(ref, context)
      return String(resolved ?? '')
    }
    catch {
      return ''
    }
  })
}

/**
 * Разрешает условие вида "var_name" или "!var_name".
 */
export function resolveCondition(condition: string, context: ResolveContext): boolean {
  const trimmed = condition.trim()

  // Негация
  if (trimmed.startsWith('!')) {
    const positiveCondition = trimmed.slice(1).trim()
    return !resolveCondition(positiveCondition, context)
  }

  // Референс
  if (trimmed.startsWith('@')) {
    try {
      const value = resolveRef(trimmed, context)
      return isTruthy(value)
    }
    catch {
      return false
    }
  }

  // Прямой ключ (добавляем @ автоматически)
  try {
    const value = resolveRef(`@${trimmed}`, context)
    return isTruthy(value)
  }
  catch {
    return false
  }
}

/**
 * Разрешает директиву {var, map, default}.
 * var может быть "@var" или "key.@var" (динамический ключ).
 */
export function resolveVarMapDefault(
  varPath: string,
  map: Record<string, JsonValue>,
  defaultValue: JsonValue | undefined,
  context: ResolveContext,
): JsonValue {
  let resolvedVarPath = varPath

  // Проверяем на динамический ключ вида "text_expanded.@main_ref"
  if (resolvedVarPath.includes('.@')) {
    const parts = resolvedVarPath.split('.')
    const resolvedParts = parts.map((part) => {
      if (part.startsWith('@')) {
        try {
          const refValue = resolveRef(part, context)
          return String(refValue ?? '')
        }
        catch {
          return part
        }
      }
      return part
    })
    resolvedVarPath = resolvedParts.join('.')
  }

  // Разрешаем переменную
  let varValue: JsonValue
  try {
    if (resolvedVarPath.startsWith('@')) {
      varValue = resolveRef(resolvedVarPath, context)
    }
    else {
      // Попробуем как прямой ключ
      varValue = context.vars[resolvedVarPath] ?? context.data[resolvedVarPath] ?? null
    }
  }
  catch {
    varValue = null
  }

  // Приводим к строковому ключу для поиска в map
  const mapKey = String(varValue ?? '')

  // Ищем в map
  if (mapKey in map) {
    return map[mapKey]
  }

  // Возвращаем default или null
  return defaultValue ?? null
}

/**
 * Рекурсивно разрешает значение, заменяя @refs и интерполяции.
 */
export function resolveValue(value: JsonValue, context: ResolveContext): JsonValue {
  // Null/undefined
  if (value === null || value === undefined) {
    return value
  }

  // String: проверяем на @ref и интерполяцию
  if (typeof value === 'string') {
    // Полный @ref
    if (value.startsWith('@') && !value.includes(' ') && !value.includes('$$')) {
      try {
        return resolveRef(value, context)
      }
      catch {
        return value
      }
    }

    // Интерполяция $$@var$$
    if (value.includes('$$@')) {
      return resolveInterpolation(value, context)
    }

    return value
  }

  // Number, boolean
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value
  }

  // Array
  if (Array.isArray(value)) {
    return value.map(item => resolveValue(item, context))
  }

  // Object (не обрабатываем директивы здесь, только refs)
  if (typeof value === 'object') {
    const result: Record<string, JsonValue> = {}
    for (const [key, val] of Object.entries(value)) {
      result[key] = resolveValue(val as JsonValue, context)
    }
    return result
  }

  return value
}
