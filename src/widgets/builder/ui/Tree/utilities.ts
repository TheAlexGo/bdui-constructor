import type { UniqueIdentifier } from '@dnd-kit/core'
import type { FlattenedItem, TreeItem, TreeItems } from './types.ts'

import { arrayMove } from '@dnd-kit/sortable'

const platform = typeof navigator !== 'undefined'
  ? ((navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform ?? navigator.userAgent ?? 'unknown')
  : 'unknown'

export const iOS = /iPad|iPhone|iPod/.test(platform)

function getDragDepth(offset: number, indentationWidth: number) {
  return Math.round(offset / indentationWidth)
}

export function getProjection(
  items: FlattenedItem[],
  activeId: UniqueIdentifier,
  overId: UniqueIdentifier,
  dragOffset: number,
  indentationWidth: number,
) {
  const overItemIndex = items.findIndex(({ id }) => id === overId)
  const activeItemIndex = items.findIndex(({ id }) => id === activeId)
  if (activeItemIndex === -1 || overItemIndex === -1) {
    return {
      depth: 0,
      maxDepth: 0,
      minDepth: 0,
      parentId: null,
    }
  }

  const activeItem = items[activeItemIndex]
  const newItems = arrayMove(items, activeItemIndex, overItemIndex)
  const previousItem = newItems[overItemIndex - 1]
  const nextItem = newItems[overItemIndex + 1]
  const dragDepth = getDragDepth(dragOffset, indentationWidth)
  const projectedDepth = activeItem.depth + dragDepth
  const maxDepth = getMaxDepth({
    previousItem,
  })
  const minDepth = getMinDepth({ nextItem })
  let depth = projectedDepth

  if (projectedDepth >= maxDepth) {
    depth = maxDepth
  }
  else if (projectedDepth < minDepth) {
    depth = minDepth
  }

  return { depth, maxDepth, minDepth, parentId: getParentId() }

  function getParentId() {
    if (depth === 0 || !previousItem) {
      return null
    }

    if (depth === previousItem.depth) {
      return previousItem.parentId
    }

    if (depth > previousItem.depth) {
      return previousItem.id
    }

    const newParent = newItems
      .slice(0, overItemIndex)
      .reverse()
      .find(item => item.depth === depth)
      ?.parentId

    return newParent ?? null
  }
}

function getMaxDepth({ previousItem}: { previousItem: FlattenedItem | undefined }) {
  if (previousItem) {
    return previousItem.depth + 1
  }

  return 0
}

function getMinDepth({ nextItem}: { nextItem: FlattenedItem | undefined }) {
  if (nextItem) {
    return nextItem.depth
  }

  return 0
}

function flatten(
  items: TreeItems,
  parentId: UniqueIdentifier | null = null,
  depth = 0,
): FlattenedItem[] {
  return items.reduce<FlattenedItem[]>((acc, item, index) => {
    return [
      ...acc,
      { ...item, parentId, depth, index },
      ...flatten(item.items, item.id, depth + 1),
    ]
  }, [])
}

export function flattenTree(items: TreeItems): FlattenedItem[] {
  return flatten(items)
}

/**
 * Восстанавливает иерархическое дерево из плоского списка.
 */
export function buildTree(flattenedItems: FlattenedItem[], rootTitle = 'root'): TreeItems {
  const root: TreeItem = { id: 'root', type: 'container', title: rootTitle, items: [] }
  const nodes: Record<string, TreeItem> = { [root.id]: root }
  const items = flattenedItems.map(item => ({ ...item, items: [] }))

  for (const item of items) {
    const { id, items: itemChildren, type } = item
    const parentId = item.parentId ?? root.id
    const parent = nodes[parentId] ?? findItem(items, parentId) ?? root

    const node = { id, items: itemChildren, type, title: item.title }
    nodes[id] = node
    parent.items.push(node)
  }

  return root.items
}

export function findItem(items: TreeItem[], itemId: UniqueIdentifier) {
  return items.find(({ id }) => id === itemId)
}

export function findItemDeep(
  items: TreeItems,
  itemId: UniqueIdentifier,
): TreeItem | undefined {
  for (const item of items) {
    const { id, items } = item

    if (id === itemId) {
      return item
    }

    if (items.length) {
      const child = findItemDeep(items, itemId)

      if (child) {
        return child
      }
    }
  }

  return undefined
}

export function removeItem(items: TreeItems, id: UniqueIdentifier): TreeItems {
  const newItems: TreeItems = []

  for (const item of items) {
    if (item.id === id) {
      continue
    }

    if (item.items.length) {
      const nextItems: TreeItems = removeItem(item.items, id)
      const shouldReplace = nextItems !== item.items
      newItems.push(shouldReplace ? { ...item, items: nextItems } : item)
      continue
    }

    newItems.push(item)
  }

  return newItems
}

export function setProperty<T extends keyof TreeItem>(
  items: TreeItems,
  id: UniqueIdentifier,
  property: T,
  setter: (value: TreeItem[T]) => TreeItem[T],
): TreeItems {
  let didChange = false

  const next = items.map((item) => {
    if (item.id === id) {
      didChange = true
      return {
        ...item,
        [property]: setter(item[property]),
      } as TreeItem
    }

    if (!item.items.length) {
      return item
    }

    const nextChildren = setProperty(item.items, id, property, setter)

    // Если дети не изменились — оставляем тот же объект item
    if (nextChildren === item.items) {
      return item
    }

    didChange = true
    return {
      ...item,
      items: nextChildren,
    }
  })

  return didChange ? next : items
}

function countChildren(items: TreeItem[], count = 0): number {
  return items.reduce((acc, { items }) => {
    if (items.length) {
      return countChildren(items, acc + 1)
    }

    return acc + 1
  }, count)
}

export function getChildCount(items: TreeItems, id: UniqueIdentifier) {
  const item = findItemDeep(items, id)

  return item ? countChildren(item.items) : 0
}

export function removeChildrenOf(
  items: FlattenedItem[],
  ids: UniqueIdentifier[],
) {
  const excludeParentIds = [...ids]

  return items.filter((item) => {
    if (item.parentId && excludeParentIds.includes(item.parentId)) {
      if (item.items.length) {
        excludeParentIds.push(item.id)
      }
      return false
    }

    return true
  })
}
