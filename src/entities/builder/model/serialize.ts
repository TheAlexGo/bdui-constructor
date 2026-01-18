import type {
  BuilderEntry,
  BuilderNode,
  BuilderSerializedTree,
  BuilderState,
  BuilderTemplateNode,
} from './types'

/**
 * Удаляет внутренние поля из узла перед сериализацией.
 */
export function stripInternalFields(node: BuilderNode): BuilderTemplateNode {
  const { id, type, items, template_name, ...rest } = node
  const nextItems = items?.map(stripInternalFields)

  if (type === 'template') {
    return {
      id,
      template_name: typeof template_name === 'string' ? template_name : '',
      ...(nextItems ? { items: nextItems } : {}),
      ...rest,
    }
  }

  return {
    id,
    type,
    ...(nextItems ? { items: nextItems } : {}),
    ...rest,
  }
}

/**
 * Преобразует дерево конструктора в JSON-структуру BDUI.
 */
export function buildSerializedTree(
  templates: Record<string, BuilderNode>,
  entries: BuilderEntry[],
  variables: BuilderState['variables'] = {},
): BuilderSerializedTree {
  const serializeEntryValue = (value: unknown): unknown => {
    if (!value || typeof value !== 'object') {
      return value
    }

    if (Array.isArray(value)) {
      return value.map(item => serializeEntryValue(item))
    }

    const record = value as Record<string, unknown>
    const nextRecord: Record<string, unknown> = {}

    for (const [key, entryValue] of Object.entries(record)) {
      if (key === 'items' && Array.isArray(entryValue)) {
        nextRecord[key] = entryValue.map(item => stripInternalFields(item as BuilderNode))
        continue
      }

      nextRecord[key] = serializeEntryValue(entryValue)
    }

    return nextRecord
  }

  const nextEntries = entries.map((entry) => {
    const nextEntry: BuilderEntry = { ...entry }

    for (const [key, value] of Object.entries(entry)) {
      if (key === 'template_name' || key === 'id') {
        continue
      }

      nextEntry[key] = serializeEntryValue(value) as Record<string, unknown>
    }

    return nextEntry
  })

  return {
    templates: Object.fromEntries(
      Object.entries(templates).map(([name, root]) => [name, stripInternalFields(root)]),
    ),
    entries: nextEntries,
    variables,
  }
}

/**
 * Создает дерево конструктора из сериализованного шаблона.
 */
export function hydrateTreeFromTemplate(template: BuilderTemplateNode, createId: () => string): BuilderNode {
  const { items, type, id, template_name: templateName, ...rest } = template
  const isTemplateReference = typeof templateName === 'string' && templateName.trim().length > 0
  const resolvedType = isTemplateReference ? 'template' : (type ?? 'container')
  const nextItems = items?.map(item => hydrateTreeFromTemplate(item, createId))

  return {
    id: id ?? createId(),
    type: resolvedType,
    ...(isTemplateReference ? { template_name: templateName } : {}),
    ...(nextItems ? { items: nextItems } : {}),
    ...rest,
  }
}

/**
 * Восстанавливает overrides внутри entries, чтобы items имели id.
 */
export function hydrateEntryOverrides(entries: BuilderEntry[], createId: () => string): BuilderEntry[] {
  /**
   * Рекурсивно восстанавливает id в overrides entries.
   */
  const hydrateEntryValue = (value: unknown): unknown => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return value
    }

    const record = value as Record<string, unknown>
    let hasChanges = false
    const nextRecord: Record<string, unknown> = {}

    for (const [key, entryValue] of Object.entries(record)) {
      if (key === 'items' && Array.isArray(entryValue)) {
        nextRecord[key] = entryValue.map(item => hydrateTreeFromTemplate(item as BuilderTemplateNode, createId))
        hasChanges = true
        continue
      }

      const nextValue = hydrateEntryValue(entryValue)
      nextRecord[key] = nextValue
      if (nextValue !== entryValue) {
        hasChanges = true
      }
    }

    return hasChanges ? nextRecord : value
  }

  return entries.map((entry) => {
    const nextEntry: BuilderEntry = { ...entry }

    for (const [key, value] of Object.entries(entry)) {
      if (key === 'template_name' || key === 'id') {
        continue
      }

      const nextValue = hydrateEntryValue(value)
      if (nextValue !== value) {
        nextEntry[key] = nextValue as Record<string, unknown>
      }
    }

    return nextEntry
  })
}

/**
 * Восстанавливает состояние конструктора из JSON-структуры BDUI.
 */
export function hydrateStateFromSerialized(data: BuilderSerializedTree, createId: () => string): BuilderState | null {
  const templateEntries = Object.entries(data.templates ?? {})
  if (templateEntries.length === 0) {
    return null
  }

  const templates = Object.fromEntries(
    templateEntries.map(([name, template]) => [name, hydrateTreeFromTemplate(template, createId)]),
  )

  return {
    templates,
    entries: hydrateEntryOverrides(data.entries ?? [], createId),
    variables: data.variables ?? {},
  }
}
