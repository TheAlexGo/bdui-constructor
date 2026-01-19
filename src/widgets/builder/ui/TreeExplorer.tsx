import type { BuilderComponentType, BuilderNode } from '@/entities/builder'
import type { TreeItem } from '@/widgets/builder/ui/Tree/types.ts'

import { Button } from '@/components/ui/button'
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
  /**
   * Имя шаблона, показываемого в структуре.
   */
  activeTemplateName: string
  /**
   * Режим панели структуры.
   */
  mode: 'template' | 'entry'
  /**
   * Контекстная подпись выбранного шаблона.
   */
  contextLabel?: string
  /**
   * Коллбек возврата к основной структуре.
   */
  onBack?: () => void
}

/**
 * Возвращает подпись для узла дерева на основе его типа и свойств.
 */
function getNodeLabel(node: BuilderNode): string {
  if (node.type === 'template') {
    return node.template_name ? `Шаблон: ${node.template_name}` : 'Шаблон'
  }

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
  activeTemplateName,
  mode,
  contextLabel,
  onBack,
}: TreeExplorerProps) {
  const isTemplateMode = mode === 'template'
  const hasHeaderActions = isTemplateMode || Boolean(onBack)
  const resolvedContextLabel = contextLabel ?? (isTemplateMode ? '' : 'Шаблон entry:')

  return (
    <Card className={`${styles.panel} ${styles.panelFill} ${styles.treePanel}`}>
      <CardHeader className={styles.panelHeader}>
        <div className={styles.panelHeaderRow}>
          <CardTitle>Структура</CardTitle>
          {hasHeaderActions && (
            <div className={styles.panelHeaderActions}>
              {onBack && (
                <Button size="sm" variant="ghost" onClick={onBack}>
                  Назад
                </Button>
              )}
              {isTemplateMode && <RegistryPalette onAdd={onAdd} />}
            </div>
          )}
        </div>
        {resolvedContextLabel && (
          <div className={styles.templateRow}>
            <div className={styles.entriesHint}>
              {resolvedContextLabel}
              {' '}
              {activeTemplateName || 'не выбран'}
            </div>
          </div>
        )}
        <CardDescription>
          {isTemplateMode
            ? 'Выберите элемент для редактирования или перестановки.'
            : 'Выберите элемент, чтобы задать значения для entry.'}
        </CardDescription>
      </CardHeader>
      <CardContent className={`${styles.panelContent} ${styles.panelContentFill}`}>
        <ScrollArea className={styles.treeScroll}>
          <div className={styles.treeList}>
            <SortableTree
              tree={convertItems(root)}
              collapsible
              indicator={isTemplateMode}
              removable={isTemplateMode}
              draggable={isTemplateMode}
              selectedId={selectedId}
              onSelect={onSelect}
              onRemove={isTemplateMode ? onRemove : undefined}
              onCollapse={onCollapse}
              onSwap={isTemplateMode ? onSwap : undefined}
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
