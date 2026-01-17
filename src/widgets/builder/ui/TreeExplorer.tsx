import type { BuilderComponentType, BuilderNode } from '@/entities/builder'
import type { TreeItem } from '@/widgets/builder/ui/Tree/types.ts'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { builderComponentsByType } from '@/entities/builder'
import { RegistryPalette } from '@/widgets/builder/ui/RegistryPalette'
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
   * Коллбек для перемещения элементов между контейнерами.
   */
  onSwap: (fromParentId: string, fromIndex: number, toParentId: string, toIndex: number) => void
  /**
   * Коллбек удаления узла.
   */
  onRemove: (nodeId: string) => void
  /**
   * Коллбек сворачивания узла.
   */
  onCollapse: (nodeId: string) => void
  /**
   * Коллбек добавления компонента в дерево.
   */
  onAdd: (type: BuilderComponentType) => void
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
  onCollapse,
  onAdd,
}: TreeExplorerProps) {
  return (
    <Card className={`${styles.panel} ${styles.panelFill}`}>
      <CardHeader className={styles.panelHeader}>
        <div className={styles.panelHeaderRow}>
          <CardTitle>Структура</CardTitle>
          <RegistryPalette onAdd={onAdd} />
        </div>
        <CardDescription>Выберите элемент для редактирования или перестановки.</CardDescription>
      </CardHeader>
      <CardContent className={`${styles.panelContent} ${styles.panelContentFill}`}>
        <ScrollArea className={styles.treeScroll}>
          <div className={styles.treeList}>
            <SortableTree
              tree={convertItems(root)}
              collapsible
              indicator
              removable
              selectedId={selectedId}
              onSelect={onSelect}
              onRemove={onRemove}
              onCollapse={onCollapse}
              onSwap={onSwap}
            />
          </div>
          <ScrollBar orientation="horizontal" />
          <ScrollBar orientation="vertical" />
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
