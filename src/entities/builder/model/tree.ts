import type {
  BuilderComponentMeta,
  BuilderComponentType,
  BuilderNode,
  BuilderNodeLocation,
} from './types'
import { builderComponentsByType } from './registry'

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
      acc[prop.key] = prop.defaultValue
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
 * Находит узел по id и возвращает его позицию в дереве.
 */
export function findNodeById(root: BuilderNode, nodeId: string, parent: BuilderNode | null = null): BuilderNodeLocation | null {
  if (root.id === nodeId) {
    return {
      node: root,
      parent,
      index: parent?.items?.findIndex(item => item.id === nodeId) ?? -1,
    }
  }

  if (!root.items) {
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
    const nextItem = updateNodeById(item, nodeId, updater)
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
export function appendChildNode(root: BuilderNode, parentId: string, child: BuilderNode): BuilderNode {
  return updateNodeById(root, parentId, (node) => {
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
  const nextItems: BuilderNode[] = []

  for (const item of root.items) {
    if (item.id === nodeId) {
      changed = true
      continue
    }

    const nextItem = removeNodeById(item, nodeId)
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
 * Меняет местами элементы внутри родительского контейнера.
 */
export function swapSiblingNodes(root: BuilderNode, parentId: string, fromIndex: number, toIndex: number): BuilderNode {
  if (fromIndex === toIndex) {
    return root
  }

  return updateNodeById(root, parentId, (node) => {
    if (!node.items) {
      return node
    }

    const items = [...node.items]
    if (!items[fromIndex] || !items[toIndex]) {
      return node
    }

    const temp = items[fromIndex]
    items[fromIndex] = items[toIndex]
    items[toIndex] = temp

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
