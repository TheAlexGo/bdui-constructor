import type { Item, NodeBinding, TemplateRef } from '@ok/bdui-renderer'
import type { BuilderItem, BuilderNode } from './types'
import { createBuilderId, findNodeById } from './tree'
import { getNodeBinding, isBuilderNode, isTemplateRef } from './types'

/**
 * Результат построения виртуального дерева шаблона с учетом overrides.
 */
export interface BuilderVirtualTreeResult {
  /**
   * Дерево, где применены overrides текущего инстанса.
   */
  tree: BuilderNode
  /**
   * Карта ownerId для узлов, показывающая контейнер, в чьём items хранится узел.
   */
  ownerMap: Record<string, string | null>
}

/**
 * Собирает все id узлов в TemplateDef для фильтрации overrides.
 */
export function collectTemplateNodeIds(root: BuilderNode): Set<string> {
  const ids = new Set<string>()

  const visit = (node: BuilderItem) => {
    if (node.id) {
      ids.add(node.id)
    }
    if (isBuilderNode(node) && node.items) {
      node.items.forEach(visit)
    }
  }

  visit(root)
  return ids
}

/**
 * Удаляет overrides, которые не соответствуют id узлов в новом TemplateDef.
 */
export function sanitizeOverridesForTemplate(overrides: TemplateRef, template: BuilderNode): TemplateRef {
  const allowedIds = collectTemplateNodeIds(template)
  const nextEntries = Object.entries(overrides).filter(([key]) => {
    return key === 'template_name' || key === 'id' || allowedIds.has(key)
  })

  return Object.fromEntries(nextEntries) as TemplateRef
}

/**
 * Строит виртуальное дерево шаблона с применением overrides инстанса.
 */
export function buildVirtualTree(template: BuilderNode, overrides: TemplateRef): BuilderVirtualTreeResult {
  const ownerMap: Record<string, string | null> = {}

  const buildItem = (item: BuilderItem | Item, ownerId: string | null): BuilderItem => {
    const normalizedItem = ensureBuilderItem(item)
    if (normalizedItem.id) {
      ownerMap[normalizedItem.id] = ownerId
    }

    if (isTemplateRef(normalizedItem)) {
      return normalizedItem
    }

    const binding = normalizedItem.id ? getNodeBinding(overrides[normalizedItem.id]) : null
    const { items: overrideItemsRaw, ...overrideProps } = binding ?? {}
    const overrideItems = Array.isArray(overrideItemsRaw)
      ? overrideItemsRaw.map(child => ensureBuilderItem(child))
      : null
    const nextItemsSource = overrideItems ?? normalizedItem.items ?? []
    const nextOwner = overrideItems ? normalizedItem.id ?? null : ownerId
    const nextItems = nextItemsSource.map(child => buildItem(child, nextOwner))
    const shouldKeepItems = overrideItems !== null || Boolean(normalizedItem.items)

    return {
      ...normalizedItem,
      ...overrideProps,
      ...(shouldKeepItems ? { items: nextItems } : { items: undefined }),
    }
  }

  return {
    tree: buildItem(template, null) as BuilderNode,
    ownerMap,
  }
}

/**
 * Возвращает текущий список items для контейнера из виртуального дерева.
 */
export function getVirtualItems(tree: BuilderNode, containerId: string): BuilderItem[] {
  const location = findNodeById(tree, containerId)
  if (!location?.node || !isBuilderNode(location.node)) {
    return []
  }

  return location.node.items ?? []
}

/**
 * Применяет обновлённый список items к контейнеру, учитывая ownerMap.
 */
export function applyItemsOverride(
  overrides: TemplateRef,
  virtualTree: BuilderNode,
  ownerMap: Record<string, string | null>,
  containerId: string,
  nextItems: BuilderItem[],
): TemplateRef {
  const ownerId = ownerMap[containerId]

  if (ownerId) {
    const ownerItems = getVirtualItems(virtualTree, ownerId)
    const updatedOwnerItems = updateItemInList(ownerItems, containerId, (item) => {
      if (isBuilderNode(item)) {
        return {
          ...item,
          items: nextItems,
        }
      }
      return item
    })

    return setNodeBindingItems(overrides, ownerId, updatedOwnerItems)
  }

  return setNodeBindingItems(overrides, containerId, nextItems)
}

/**
 * Обновляет свойства узла через overrides или items override.
 */
export function applyNodeOverrides(
  overrides: TemplateRef,
  virtualTree: BuilderNode,
  ownerMap: Record<string, string | null>,
  nodeId: string,
  nextValues: Record<string, unknown>,
): TemplateRef {
  const ownerId = ownerMap[nodeId]
  if (ownerId) {
    const ownerItems = getVirtualItems(virtualTree, ownerId)
    const updatedOwnerItems = updateItemInList(ownerItems, nodeId, (item) => {
      if (!isBuilderNode(item)) {
        return item
      }

      return {
        ...item,
        ...nextValues,
      }
    })
    return setNodeBindingItems(overrides, ownerId, updatedOwnerItems)
  }

  return setNodeBindingProps(overrides, nodeId, nextValues)
}

/**
 * Обновляет TemplateRef-узел внутри контейнера через items override.
 */
export function applyTemplateRefOverride(
  overrides: TemplateRef,
  virtualTree: BuilderNode,
  ownerMap: Record<string, string | null>,
  templateRefId: string,
  updater: (item: BuilderItem) => BuilderItem,
): TemplateRef {
  const ownerId = ownerMap[templateRefId]

  if (ownerId) {
    const ownerItems = getVirtualItems(virtualTree, ownerId)
    const updatedOwnerItems = updateItemInList(ownerItems, templateRefId, updater)
    return setNodeBindingItems(overrides, ownerId, updatedOwnerItems)
  }

  const location = findNodeById(virtualTree, templateRefId)
  const parentId = location?.parent?.id
  if (!parentId) {
    return overrides
  }

  const parentItems = getVirtualItems(virtualTree, parentId)
  const updatedParentItems = updateItemInList(parentItems, templateRefId, updater)
  return applyItemsOverride(overrides, virtualTree, ownerMap, parentId, updatedParentItems)
}

function setNodeBindingItems(overrides: TemplateRef, nodeId: string, items: BuilderItem[]): TemplateRef {
  const sanitizedItems = stripCollapsedItems(items)
  const current = getNodeBinding(overrides[nodeId]) ?? {}
  const nextBinding = {
    ...current,
    items: sanitizedItems,
  }

  return {
    ...overrides,
    [nodeId]: nextBinding,
  }
}

function stripCollapsedItems(items: BuilderItem[]): BuilderItem[] {
  return items.map((item) => {
    if (isTemplateRef(item)) {
      return item
    }

    const { collapsed, items: childItems, ...rest } = item
    const nextItems = childItems ? stripCollapsedItems(childItems) : childItems
    return {
      ...rest,
      ...(nextItems ? { items: nextItems } : {}),
    }
  })
}

function ensureBuilderItem(item: BuilderItem | Item): BuilderItem {
  if (isTemplateRef(item)) {
    const { id, template_name, ...rest } = item
    const sanitizedOverrides = Object.fromEntries(
      Object.entries(rest).filter(([key]) => key !== 'items'),
    ) as Record<string, string | NodeBinding | undefined>
    return {
      id: id ?? createBuilderId(),
      template_name,
      ...sanitizedOverrides,
    }
  }

  const node = item as BuilderNode
  const nextItems = node.items?.map(child => ensureBuilderItem(child))
  return {
    ...node,
    id: node.id ?? createBuilderId(),
    ...(nextItems ? { items: nextItems } : {}),
  }
}

export function setNodeBindingProps(overrides: TemplateRef, nodeId: string, nextValues: Record<string, unknown>): TemplateRef {
  const current = getNodeBinding(overrides[nodeId]) ?? {}
  const nextBinding: NodeBinding = { ...current }

  Object.entries(nextValues).forEach(([key, value]) => {
    if (value === undefined) {
      delete nextBinding[key]
    }
    else {
      nextBinding[key] = value
    }
  })

  if (Object.keys(nextBinding).length === 0) {
    const nextOverrides = { ...overrides }
    delete nextOverrides[nodeId]
    return nextOverrides
  }

  return {
    ...overrides,
    [nodeId]: nextBinding,
  }
}

function updateItemInList(items: BuilderItem[], nodeId: string, updater: (item: BuilderItem) => BuilderItem): BuilderItem[] {
  let changed = false

  const nextItems = items.map((item) => {
    if (item.id === nodeId) {
      changed = true
      return updater(item)
    }

    if (!isBuilderNode(item) || !item.items?.length) {
      return item
    }

    const nextChildren = updateItemInList(item.items, nodeId, updater)
    if (nextChildren === item.items) {
      return item
    }

    changed = true
    return {
      ...item,
      items: nextChildren,
    }
  })

  return changed ? nextItems : items
}
