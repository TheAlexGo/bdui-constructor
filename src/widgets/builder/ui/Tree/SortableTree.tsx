import type {
  DragEndEvent,
  DragMoveEvent,
  DragOverEvent,
  DragStartEvent,
  DropAnimation,
  Modifier,
  UniqueIdentifier,
} from '@dnd-kit/core'
import type { FlattenedItem, SensorContext, TreeItems, TreeItem as TreeItemType } from './types.ts'
import {
  closestCenter,
  defaultDropAnimation,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { builderComponentsByType } from '@/entities/builder'
import { SortableTreeItem, TreeItem } from './components'
import { sortableTreeKeyboardCoordinates } from './keyboardCoordinates.ts'
import {
  flattenTree,
  getChildCount,
  getProjection,
  removeChildrenOf,
} from './utilities.ts'

const measuring = {
  droppable: {
    strategy: MeasuringStrategy.Always,
  },
}

const dropAnimationConfig: DropAnimation = {
  keyframes({ transform }) {
    return [
      { opacity: 1, transform: CSS.Transform.toString(transform.initial) },
      {
        opacity: 0,
        transform: CSS.Transform.toString({
          ...transform.final,
          x: transform.final.x + 5,
          y: transform.final.y + 5,
        }),
      },
    ]
  },
  easing: 'ease-out',
  sideEffects({ active }) {
    active.node.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: defaultDropAnimation.duration,
      easing: defaultDropAnimation.easing,
    })
  },
}

const adjustTranslate: Modifier = ({ transform }) => {
  return {
    ...transform,
    y: transform.y - 25,
  }
}

interface Props {
  /**
   * Корневой узел дерева для сортировки.
   */
  tree: TreeItemType
  /**
   * Идентификатор выбранного узла.
   */
  selectedId?: string
  /**
   * Разрешает сворачивание узлов с дочерними элементами.
   */
  collapsible?: boolean
  /**
   * Ширина отступа для визуальной иерархии.
   */
  indentationWidth?: number
  /**
   * Включает индикатор позиции при перетаскивании.
   */
  indicator?: boolean
  /**
   * Показывает кнопку удаления узлов.
   */
  removable?: boolean
  /**
   * Коллбек выбора узла.
   */
  onSelect?: (id: string) => void
  /**
   * Коллбек удаления узла.
   */
  onRemove?: (id: string) => void
  /**
   * Коллбек переключения сворачивания узла.
   */
  onCollapse?: (id: string) => void
  /**
   * Коллбек перемещения узла между контейнерами.
   */
  onSwap?: (fromParentId: string, fromIndex: number, toParentId: string, toIndex: number) => void
  /**
   * Коллбек редактирования TemplateRef (переход в overrides).
   */
  onEditTemplateRef?: (id: string) => void
  /**
   * Разрешает перетаскивание и изменение структуры.
   */
  draggable?: boolean
}

export function SortableTree({
  tree,
  selectedId,
  collapsible,
  indicator = false,
  indentationWidth = 16,
  removable,
  onSelect,
  onRemove,
  onCollapse,
  onSwap,
  onEditTemplateRef,
  draggable = true,
}: Props) {
  const items = useMemo<TreeItems>(() => [tree], [tree])
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null)
  const [overId, setOverId] = useState<UniqueIdentifier | null>(null)
  const [offsetLeft, setOffsetLeft] = useState(0)

  const flattenedItems = useMemo(() => {
    const flattenedTree = flattenTree(items)
    const collapsedItems = flattenedTree.reduce<UniqueIdentifier[]>(
      (acc, { items, collapsed, id }) =>
        collapsed && items.length ? [...acc, id] : acc,
      [],
    )

    return removeChildrenOf(
      flattenedTree,
      activeId != null ? [activeId, ...collapsedItems] : collapsedItems,
    )
  }, [activeId, items])
  const projected
    = activeId && overId
      ? getProjection(
          flattenedItems,
          activeId,
          overId,
          offsetLeft,
          indentationWidth,
        )
      : null
  const sensorContext: SensorContext = useRef({
    items: flattenedItems,
    offset: offsetLeft,
  })
  const [coordinateGetter] = useState(() =>
    sortableTreeKeyboardCoordinates(sensorContext, indicator, indentationWidth),
  )
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter,
    }),
  )

  const sortedIds = useMemo(
    () => flattenedItems.map(({ id }) => id),
    [flattenedItems],
  )
  const activeItem = activeId
    ? flattenedItems.find(({ id }) => id === activeId)
    : null

  useEffect(() => {
    sensorContext.current = {
      items: flattenedItems,
      offset: offsetLeft,
    }
  }, [flattenedItems, offsetLeft])

  useEffect(() => {
    return () => {
      document.body.style.setProperty('cursor', '')
    }
  }, [])

  if (!draggable) {
    return (
      <>
        {flattenedItems.map(({ id, title, items, collapsed, depth, type, kind }) => {
          const meta = builderComponentsByType[type] ?? { title: 'Unknown' }
          const isTemplateRef = kind === 'template_ref'
          return (
            <TreeItem
              key={id}
              title={title}
              description={isTemplateRef ? 'TemplateRef' : meta.title}
              badge={isTemplateRef ? 'Шаблон' : undefined}
              selected={selectedId !== undefined && id.toString() === selectedId}
              depth={depth}
              indentationWidth={indentationWidth}
              collapsed={Boolean(collapsed && items.length)}
              onEdit={isTemplateRef ? () => onEditTemplateRef?.(id.toString()) : undefined}
              onSelect={() => {
                onSelect?.(id.toString())
              }}
              onCollapse={
                collapsible && items.length
                  ? () => onCollapse?.(id.toString())
                  : undefined
              }
              onRemove={removable ? () => onRemove?.(id.toString()) : undefined}
            />
          )
        })}
      </>
    )
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      measuring={measuring}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <SortableContext items={sortedIds} strategy={verticalListSortingStrategy}>
        {flattenedItems.map(({ id, title, items, collapsed, depth, type, kind }) => {
          const meta = builderComponentsByType[type] ?? { title: 'Unknown' }
          const isTemplateRef = kind === 'template_ref'
          return (
            <SortableTreeItem
              key={id}
              id={id}
              title={title}
              description={isTemplateRef ? 'TemplateRef' : meta.title}
              badge={isTemplateRef ? 'Шаблон' : undefined}
              selected={selectedId !== undefined && id.toString() === selectedId}
              depth={id === activeId && projected ? projected.depth : depth}
              indentationWidth={indentationWidth}
              indicator={indicator}
              collapsed={Boolean(collapsed && items.length)}
              onEdit={isTemplateRef ? () => onEditTemplateRef?.(id.toString()) : undefined}
              onSelect={() => {
                onSelect?.(id.toString())
              }}
              onCollapse={
                collapsible && items.length
                  ? () => onCollapse?.(id.toString())
                  : undefined
              }
              onRemove={removable ? () => onRemove?.(id.toString()) : undefined}
            />
          )
        })}
        {createPortal(
          <DragOverlay
            dropAnimation={dropAnimationConfig}
            modifiers={indicator ? [adjustTranslate] : undefined}
          >
            {activeId && activeItem
              ? (
                  <SortableTreeItem
                    id={activeId}
                    depth={activeItem.depth}
                    clone
                    childCount={getChildCount(items, activeId) + 1}
                    title={activeItem.title}
                    description={activeItem.kind === 'template_ref'
                      ? 'TemplateRef'
                      : (builderComponentsByType[activeItem.type] ?? { title: 'Unknown' }).title}
                    badge={activeItem.kind === 'template_ref' ? 'Шаблон' : undefined}
                    indentationWidth={indentationWidth}
                  />
                )
              : null}
          </DragOverlay>,
          document.body,
        )}
      </SortableContext>
    </DndContext>
  )

  function handleDragStart({ active: { id: activeId } }: DragStartEvent) {
    setActiveId(activeId)
    setOverId(activeId)

    document.body.style.setProperty('cursor', 'grabbing')
  }

  function handleDragMove({ delta }: DragMoveEvent) {
    setOffsetLeft(delta.x)
  }

  function handleDragOver({ over }: DragOverEvent) {
    setOverId(over?.id ?? null)
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    resetState()

    if (projected && over) {
      const { depth, parentId } = projected
      const clonedItems: FlattenedItem[] = JSON.parse(
        JSON.stringify(flattenTree(items)),
      )
      const overIndex = clonedItems.findIndex(({ id }) => id === over.id)
      const activeIndex = clonedItems.findIndex(({ id }) => id === active.id)
      if (overIndex === -1 || activeIndex === -1) {
        return
      }
      const activeTreeItem = clonedItems[activeIndex]

      clonedItems[activeIndex] = { ...activeTreeItem, depth, parentId }

      const sortedItems = arrayMove(clonedItems, activeIndex, overIndex)
      const fromParentId = activeTreeItem.parentId ?? tree.id
      const toParentId = (parentId ?? tree.id) as UniqueIdentifier
      const siblings = sortedItems.filter(item => item.parentId === parentId)
      const toIndex = siblings.findIndex(item => item.id === active.id)
      const fromIndex = activeTreeItem.index

      if (toIndex === -1 || (fromParentId === toParentId && fromIndex === toIndex)) {
        return
      }

      onSwap?.(
        fromParentId.toString(),
        fromIndex,
        toParentId.toString(),
        toIndex,
      )
    }
  }

  function handleDragCancel() {
    resetState()
  }

  function resetState() {
    setOverId(null)
    setActiveId(null)
    setOffsetLeft(0)

    document.body.style.setProperty('cursor', '')
  }
}
