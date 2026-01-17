import type { ReactNode } from 'react'
import type { BuilderNode } from '@/entities/builder'
import type { TreeItem } from '@/widgets/builder/ui/Tree/types.ts'
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { builderComponentsByType } from '@/entities/builder'
import { SortableTree } from '@/widgets/builder/ui/Tree/SortableTree.tsx'
import styles from './Builder.module.css'

interface TreeExplorerProps {
  /**
   * Корневой узел дерева конструктора.
   */
  root: BuilderNode
  /**
   * Идентификатор выбранного узла.
   */
  selectedId: string
  /**
   * Коллбек выбора узла.
   */
  onSelect: (nodeId: string) => void
  /**
   * Коллбек для перестановки соседних элементов.
   */
  onSwap: (parentId: string, fromIndex: number, toIndex: number) => void
  /**
   * Коллбек удаления узла.
   */
  onRemove: (nodeId: string) => void
}

/**
 * Возвращает подпись для узла дерева на основе его типа и свойств.
 */
function getNodeLabel(node: BuilderNode): string {
  if (node.type === 'button') {
    return String(node.label ?? 'Кнопка')
  }

  if (node.type === 'input') {
    return String(node.placeholder ?? 'Поле ввода')
  }

  return builderComponentsByType[node.type].title
}

/**
 * Дерево компонентов с возможностью выбора и перестановки.
 */
export function TreeExplorer({
  root,
  selectedId,
  onSelect,
  onSwap,
  onRemove,
}: TreeExplorerProps) {
  /**
   * Рекурсивно рендерит дерево узлов.
   */
  const renderNode = (
    node: BuilderNode,
    parentId: string | null,
    index: number,
    total: number,
  ): ReactNode => {
    const meta = builderComponentsByType[node.type]
    const isSelected = node.id === selectedId
    const canMoveUp = parentId !== null && index > 0
    const canMoveDown = parentId !== null && index < total - 1
    const canRemove = parentId !== null

    return (
      <div key={node.id} className={styles.treeNode}>
        <div
          className={isSelected ? styles.treeRowSelected : styles.treeRow}
          role="button"
          tabIndex={0}
          onClick={() => onSelect(node.id)}
          onKeyDown={(event) => {
            const isEnter = event.key === 'Enter'
            const isSpace = event.key === ' ' || event.key === 'Spacebar'
            if (isSpace) {
              event.preventDefault()
            }
            if (isEnter || isSpace) {
              onSelect(node.id)
            }
          }}
        >
          <div className={styles.treeRowInfo}>
            <div className={styles.treeRowTitle}>{getNodeLabel(node)}</div>
            <div className={styles.treeRowMeta}>{meta.title}</div>
          </div>
          <div className={styles.treeActions}>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={!canMoveUp}
              onClick={(event) => {
                event.stopPropagation()
                if (parentId) {
                  onSwap(parentId, index, index - 1)
                }
              }}
            >
              <ChevronUp className={styles.treeActionIcon} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={!canMoveDown}
              onClick={(event) => {
                event.stopPropagation()
                if (parentId) {
                  onSwap(parentId, index, index + 1)
                }
              }}
            >
              <ChevronDown className={styles.treeActionIcon} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={!canRemove}
              onClick={(event) => {
                event.stopPropagation()
                onRemove(node.id)
              }}
            >
              <Trash2 className={styles.treeActionIcon} />
            </Button>
          </div>
        </div>
        {node.items && node.items.length > 0 && (
          <div className={styles.treeChildren}>
            {node.items.map((child, childIndex) => renderNode(child, node.id, childIndex, node.items!.length))}
          </div>
        )}
      </div>
    )
  }

  return (
    <Card className={styles.panel}>
      <CardHeader>
        <CardTitle>Структура</CardTitle>
        <CardDescription>Выберите элемент для редактирования или перестановки.</CardDescription>
      </CardHeader>
      <CardContent className={styles.panelContent}>
        <SortableTree
          tree={convertItems(root)}
          collapsible
          indicator
          removable
        />
        <ScrollArea className={styles.treeScroll}>
          <div className={styles.treeList}>
            {renderNode(root, null, 0, 1)}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

/**
 * Преобразует узел конструктора в формат SortableTree.
 */
function convertItems(node: BuilderNode): TreeItem {
  const meta = builderComponentsByType[node.type]
  const result: TreeItem = {
    id: node.id,
    type: node.type,
    title: getNodeLabel(node),
    description: meta.title,
    collapsed: node.collapsed,
    selected: false,
    items: [],
  }

  if (node.items) {
    result.items = node.items.map(child => convertItems(child))
  }

  return result
}
