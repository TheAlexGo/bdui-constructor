import type {
  BuilderNode,
  BuilderSerializedTree,
  BuilderTemplateNode,
} from './types'

/**
 * Удаляет внутренние поля из узла перед сериализацией.
 */
export function stripInternalFields(node: BuilderNode): BuilderTemplateNode {
  const { id: _id, type, items, ...rest } = node
  const nextItems = items?.map(stripInternalFields)

  return {
    type,
    ...(nextItems ? { items: nextItems } : {}),
    ...rest,
  }
}

/**
 * Преобразует дерево конструктора в JSON-структуру BDUI.
 */
export function buildSerializedTree(root: BuilderNode): BuilderSerializedTree {
  return {
    templates: {
      root: stripInternalFields(root),
    },
    entries: [
      {
        template_name: 'root',
      },
    ],
    variables: {},
  }
}

/**
 * Создает дерево конструктора из сериализованного шаблона.
 */
export function hydrateTreeFromTemplate(template: BuilderTemplateNode, createId: () => string): BuilderNode {
  const { items, type, ...rest } = template

  return {
    id: createId(),
    type,
    ...(items ? { items: items.map(item => hydrateTreeFromTemplate(item, createId)) } : {}),
    ...rest,
  }
}

/**
 * Восстанавливает дерево конструктора из JSON-структуры BDUI.
 */
export function hydrateTreeFromSerialized(data: BuilderSerializedTree, createId: () => string): BuilderNode | null {
  const entry = data.entries?.[0]
  if (!entry) {
    return null
  }

  const template = data.templates?.[entry.template_name]
  if (!template) {
    return null
  }

  return hydrateTreeFromTemplate(template, createId)
}
