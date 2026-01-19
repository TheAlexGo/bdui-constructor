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
  const { id, type, items, ...rest } = node
  const nextItems = items?.map(stripInternalFields)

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
  return {
    templates: Object.fromEntries(
      Object.entries(templates).map(([name, root]) => [name, stripInternalFields(root)]),
    ),
    entries,
    variables,
  }
}

/**
 * Создает дерево конструктора из сериализованного шаблона.
 */
export function hydrateTreeFromTemplate(template: BuilderTemplateNode, createId: () => string): BuilderNode {
  const { items, type, id, ...rest } = template

  return {
    id: id ?? createId(),
    type,
    ...(items ? { items: items.map(item => hydrateTreeFromTemplate(item, createId)) } : {}),
    ...rest,
  }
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
    entries: data.entries ?? [],
    variables: data.variables ?? {},
  }
}
