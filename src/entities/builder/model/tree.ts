import type {
  BuilderComponentMeta,
  BuilderComponentType,
  BuilderItem,
  BuilderNode,
  BuilderNodeLocation,
  BuilderTemplateRef,
} from './types'
import { mapBuilderPropKey } from './propKeys'
import { builderComponentsByType } from './registry'
import { isBuilderNode } from './types'

/**
 * Создает уникальный идентификатор для узла конструктора.
 */
export function createBuilderId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }

  return `node-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

/**
 * Создает новый узел с дефолтными значениями из метаданных.
 */
export function createBuilderNode(type: BuilderComponentType, meta: BuilderComponentMeta = builderComponentsByType[type]): BuilderNode {
  const props = meta.props.reduce<Record<string, unknown>>((acc, prop) => {
    if (prop.defaultValue !== undefined) {
      acc[mapBuilderPropKey(prop.key)] = prop.defaultValue
    }

    return acc
  }, {})
  const sanitizedProps = Object.fromEntries(
    Object.entries(props).filter(([key]) => !['id', 'type', 'items'].includes(key)),
  )

  return {
    ...sanitizedProps,
    id: createBuilderId(),
    type,
    items: meta.isContainer ? [] : undefined,
  }
}

/**
 * Создает новую ноду-шаблон (TemplateRef) для дерева конструктора.
 */
export function createBuilderTemplateRef(templateName: string): BuilderTemplateRef {
  return {
    id: createBuilderId(),
    template_name: templateName,
  }
}

/**
 * Находит узел по id и возвращает его позицию в дереве.
 */
export function findNodeById(root: BuilderItem, nodeId: string, parent: BuilderNode | null = null): BuilderNodeLocation | null {
  if (root.id === nodeId) {
    return {
      node: root,
      parent,
      index: parent?.items?.findIndex(item => item.id === nodeId) ?? -1,
    }
  }

  if (!isBuilderNode(root) || !root.items) {
    return null
  }

  for (let index = 0; index < root.items.length; index += 1) {
    const child = root.items[index]
    const found = findNodeById(child, nodeId, root)
    if (found) {
      return {
        ...found,
        index: found.parent === root ? index : found.index,
      }
    }
  }

  return null
}

/**
 * Обновляет узел в дереве, возвращая новый root без мутаций.
 */
export function updateNodeById(root: BuilderNode, nodeId: string, updater: (node: BuilderNode) => BuilderNode): BuilderNode {
  if (root.id === nodeId) {
    return updater(root)
  }

  if (!root.items) {
    return root
  }

  let changed = false
  const nextItems = root.items.map((item) => {
    const nextItem = isBuilderNode(item) ? updateNodeById(item, nodeId, updater) : item
    if (nextItem !== item) {
      changed = true
    }

    return nextItem
  })

  if (!changed) {
    return root
  }

  return {
    ...root,
    items: nextItems,
  }
}

/**
 * Обновляет любой элемент дерева (узел или TemplateRef) по id.
 */
export function updateItemById(root: BuilderNode, nodeId: string, updater: (node: BuilderItem) => BuilderItem): BuilderNode {
  if (root.id === nodeId) {
    const nextRoot = updater(root)
    return isBuilderNode(nextRoot) ? nextRoot : root
  }

  if (!root.items) {
    return root
  }

  let changed = false
  const nextItems = root.items.map((item) => {
    if (item.id === nodeId) {
      changed = true
      return updater(item)
    }

    if (!isBuilderNode(item)) {
      return item
    }

    const nextItem = updateItemById(item, nodeId, updater)
    if (nextItem !== item) {
      changed = true
    }

    return nextItem
  })

  if (!changed) {
    return root
  }

  return {
    ...root,
    items: nextItems,
  }
}

/**
 * Добавляет дочерний узел в контейнер.
 */
export function appendChildNode(root: BuilderNode, parentId: string, child: BuilderItem): BuilderNode {
  return updateNodeById(root, parentId, (node) => {
    const meta = builderComponentsByType[node.type]
    if (!meta?.isContainer) {
      return node
    }

    return {
      ...node,
      items: [...(node.items ?? []), child],
    }
  })
}

/**
 * Удаляет узел из дерева по id.
 */
export function removeNodeById(root: BuilderNode, nodeId: string): BuilderNode {
  if (!root.items) {
    return root
  }

  let changed = false
  const nextItems: BuilderItem[] = []

  for (const item of root.items) {
    if (item.id === nodeId) {
      changed = true
      continue
    }

    const nextItem = isBuilderNode(item) ? removeNodeById(item, nodeId) : item
    if (nextItem !== item) {
      changed = true
    }

    nextItems.push(nextItem)
  }

  if (!changed) {
    return root
  }

  return {
    ...root,
    items: nextItems,
  }
}

/**
 * Перемещает узел между контейнерами или внутри одного контейнера.
 * fromParentId/toParentId указывают на id контейнеров, а индексы — позицию в их items.
 */
export function moveNode(root: BuilderNode, fromParentId: string, fromIndex: number, toParentId: string, toIndex: number): BuilderNode {
  if (fromParentId === toParentId && fromIndex === toIndex) {
    return root
  }

  const fromLocation = findNodeById(root, fromParentId)
  const toLocation = findNodeById(root, toParentId)
  if (!fromLocation?.node || !toLocation) {
    return root
  }
  if (!isBuilderNode(toLocation.node)) {
    return root
  }
  const toMeta = builderComponentsByType[toLocation.node.type]
  if (!toMeta?.isContainer) {
    return root
  }
  if (!isBuilderNode(fromLocation.node) || !fromLocation.node.items) {
    return root
  }

  const hasSource = Boolean(fromLocation.node.items[fromIndex])
  if (!hasSource) {
    return root
  }

  if (fromParentId === toParentId) {
    return updateNodeById(root, fromParentId, (node) => {
      if (!node.items) {
        return node
      }

      const items = [...node.items]
      const [moved] = items.splice(fromIndex, 1)
      const nextIndex = Math.min(Math.max(toIndex, 0), items.length)
      items.splice(nextIndex, 0, moved)

      return {
        ...node,
        items,
      }
    })
  }

  let movedNode: BuilderItem | null = null
  const nextRoot = updateNodeById(root, fromParentId, (node) => {
    if (!node.items) {
      return node
    }

    const items = [...node.items]
    const [moved] = items.splice(fromIndex, 1)
    movedNode = moved ?? null

    return {
      ...node,
      items,
    }
  })

  if (!movedNode) {
    return root
  }

  return updateNodeById(nextRoot, toParentId, (node) => {
    const items = [...(node.items ?? [])]
    const nextIndex = Math.min(Math.max(toIndex, 0), items.length)
    if (movedNode) {
      items.splice(nextIndex, 0, movedNode)
    }

    return {
      ...node,
      items,
    }
  })
}

/**
 * Переключает состояние сворачивания узла по id.
 */
export function toggleNodeCollapsed(root: BuilderNode, nodeId: string): BuilderNode {
  return updateNodeById(root, nodeId, (node) => {
    return {
      ...node,
      collapsed: !node.collapsed,
    }
  })
}

/**
 * Создает дефолтное дерево конструктора с корневым контейнером.
 */
export function createDefaultTree(): BuilderNode {
  const root = createBuilderNode('container')
  const input = createBuilderNode('input')
  const button = createBuilderNode('button')

  return {
    ...root,
    items: [input, button],
  }
}
