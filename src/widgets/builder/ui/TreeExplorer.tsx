import type { BuilderComponentType, BuilderItem, BuilderNode } from '@/entities/builder'
import type { TreeItem } from '@/widgets/builder/ui/Tree/types.ts'
import { CircleQuestionMarkIcon } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip.tsx'
import { builderComponentsByType, isTemplateRef } from '@/entities/builder'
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
   * Коллбек добавления TemplateRef в дерево.
   */
  onAddTemplateRef: (templateName: string) => void
  /**
   * Список доступных шаблонов для TemplateRef.
   */
  templates: string[]
  /**
   * Список запрещённых шаблонов.
   */
  bannedTemplates: string[]
  /**
   * Имя шаблона, показываемого в структуре.
   */
  activeTemplateName: string
  /**
   * Режим панели структуры.
   */
  mode: 'template' | 'entry'
  /**
   * Разрешает редактирование структуры (DnD, добавление, удаление).
   */
  allowStructureEditing: boolean
  /**
   * Путь навигации по overrides.
   */
  breadcrumbs: string[]
  /**
   * Возврат на уровень выше в override-редакторе.
   */
  onNavigateBack?: () => void
  /**
   * Переход в override-редактор TemplateRef.
   */
  onEditTemplateRef?: (nodeId: string) => void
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

  return builderComponentsByType[node.type]?.title || 'Unknown'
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
  onAddTemplateRef,
  templates,
  bannedTemplates,
  activeTemplateName,
  mode,
  allowStructureEditing,
  breadcrumbs,
  onNavigateBack,
  onEditTemplateRef,
}: TreeExplorerProps) {
  const isTemplateMode = mode === 'template'
  const hasHeaderActions = allowStructureEditing
  const canGoBack = breadcrumbs.length > 1

  return (
    <Card className={`${styles.panel} ${styles.panelFill} ${styles.treePanel}`}>
      <CardHeader className={styles.panelHeader}>
        <div className={styles.panelHeaderRow}>
          <div className="flex items-center gap-1">
            <CardTitle>Структура</CardTitle>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon-sm">
                  <CircleQuestionMarkIcon className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>
                  {isTemplateMode
                    ? 'Выберите элемент для редактирования или перестановки.'
                    : 'Выберите элемент, чтобы задать значения для entry.'}
                </p>
              </TooltipContent>
            </Tooltip>
          </div>
          {hasHeaderActions && (
            <div className={styles.panelHeaderActions}>
              <RegistryPalette
                onAdd={onAdd}
                onAddTemplateRef={onAddTemplateRef}
                templates={templates}
                bannedTemplates={bannedTemplates}
              />
            </div>
          )}
        </div>
        {canGoBack && (
          <div className={styles.breadcrumbsRow}>
            <button className={styles.breadcrumbsBack} type="button" onClick={onNavigateBack}>
              Назад
            </button>
            <div className={styles.breadcrumbs}>
              {breadcrumbs.join(' / ')}
            </div>
          </div>
        )}
        {!isTemplateMode && (
          <div className={styles.templateRow}>
            <div className={styles.entriesHint}>
              Шаблон entry:
              {' '}
              {activeTemplateName || 'не выбран'}
            </div>
          </div>
        )}
      </CardHeader>
      <CardContent className={`${styles.panelContent} ${styles.panelContentFill}`}>
        <ScrollArea className={styles.treeScroll}>
          <div className={styles.treeList}>
            <SortableTree
              tree={convertItems(root)}
              collapsible
              indicator={allowStructureEditing}
              removable={allowStructureEditing}
              draggable={allowStructureEditing}
              selectedId={selectedId}
              onSelect={onSelect}
              onRemove={allowStructureEditing ? onRemove : undefined}
              onCollapse={onCollapse}
              onSwap={allowStructureEditing ? onSwap : undefined}
              onEditTemplateRef={onEditTemplateRef}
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
function convertItems(node: BuilderItem): TreeItem {
  if (isTemplateRef(node)) {
    const templateId = node.id ?? node.template_name
    return {
      id: templateId,
      type: 'template_ref',
      title: `Шаблон: ${node.template_name}`,
      description: 'TemplateRef',
      kind: 'template_ref',
      templateName: node.template_name,
      selected: false,
      items: [],
    }
  }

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
