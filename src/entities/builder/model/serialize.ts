import type { Item } from '@ok/bdui-renderer'
import type {
  BuilderEntry,
  BuilderItem,
  BuilderNode,
  BuilderSerializedTree,
  BuilderState,
  BuilderTemplateNode,
  BuilderTemplateRef,
} from './types'
import { isTemplateRef } from './types'

/**
 * Удаляет внутренние поля из узла перед сериализацией.
 */
export function stripInternalFields(node: BuilderItem): BuilderTemplateNode | BuilderTemplateRef {
  if (isTemplateRef(node)) {
    const { id, template_name, ...rest } = node
    return {
      ...(id ? { id } : {}),
      template_name,
      ...rest,
    }
  }

  const { id, type, items, collapsed, ...rest } = node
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
    ) as Record<string, BuilderTemplateNode>,
    entries,
    variables,
  }
}

/**
 * Создает дерево конструктора из сериализованного шаблона.
 */
export function hydrateTreeFromTemplate(template: Item, createId: () => string): BuilderItem {
  if (isTemplateRef(template)) {
    return {
      id: template.id ?? createId(),
      template_name: template.template_name,
      ...Object.fromEntries(
        Object.entries(template).filter(([key]) => !['id', 'template_name', 'collapsed'].includes(key)),
      ),
    }
  }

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
    templates: templates as Record<string, BuilderNode>,
    entries: data.entries ?? [],
    variables: data.variables ?? {},
  }
}
