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
 * Очищает любое значение от служебных полей (_id).
 */
function cleanValue(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value
  }

  if (Array.isArray(value)) {
    return value.map(cleanValue)
  }

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>
    const cleaned: Record<string, unknown> = {}
    
    for (const [key, val] of Object.entries(obj)) {
      // Пропускаем служебные поля
      if (key === '_id') {
        continue
      }
      
      // Если объект содержит только _id и value, извлекаем value
      if (Object.keys(obj).length === 2 && '_id' in obj && 'value' in obj) {
        return cleanValue(obj.value)
      }
      
      cleaned[key] = cleanValue(val)
    }
    
    return cleaned
  }

  return value
}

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
  
  // Очищаем все свойства от служебных полей
  const cleanedRest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(rest)) {
    cleanedRest[key] = cleanValue(value)
  }

  return {
    id,
    type,
    ...(nextItems ? { items: nextItems } : {}),
    ...cleanedRest,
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
