import type { UniqueIdentifier } from '@dnd-kit/core'
import type { BuilderEntry } from '@/entities/builder'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'

import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { CircleQuestionMarkIcon, PlusIcon, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip.tsx'
import styles from './Builder.module.css'

interface EntriesPanelProps {
  /**
   * Список entries для рендера.
   */
  entries: BuilderEntry[]
  /**
   * Индекс выбранного entry.
   */
  selectedEntryIndex: number | null
  /**
   * Выбор entry по индексу.
   */
  onSelectEntry: (index: number) => void
  /**
   * Создание нового entry.
   */
  onAddEntry: () => void
  /**
   * Удаление entry по индексу.
   */
  onRemoveEntry: (index: number) => void
  /**
   * Обновление порядка entries.
   */
  onReorderEntries: (nextEntries: BuilderEntry[]) => void
}

/**
 * Панель управления entries и их порядка.
 */
export function EntriesPanel({
  entries,
  selectedEntryIndex,
  onSelectEntry,
  onAddEntry,
  onRemoveEntry,
  onReorderEntries,
}: EntriesPanelProps) {
  const canRemove = entries.length > 1
  const entryIds = entries.map(entry => entry.id)
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const handleDragEnd = ({
    active,
    over,
  }: {
    active: { id: UniqueIdentifier }
    over: { id: UniqueIdentifier } | null
  }) => {
    if (!over || active.id === over.id) {
      return
    }

    const oldIndex = entryIds.indexOf(String(active.id))
    const newIndex = entryIds.indexOf(String(over.id))
    if (oldIndex === -1 || newIndex === -1) {
      return
    }

    const nextEntries = arrayMove(entries, oldIndex, newIndex)
    onReorderEntries(nextEntries)
  }

  return (
    <Card className={`${styles.panel} ${styles.panelFill} ${styles.entriesPanel}`}>
      <CardHeader>
        <div className="flex justify-between items-center gap-3">
          <div className="flex items-center gap-1">
            <CardTitle>Entries</CardTitle>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon-sm">
                  <CircleQuestionMarkIcon className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>
                  Создавайте и упорядочивайте варианты рендера.
                </p>
              </TooltipContent>
            </Tooltip>
          </div>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon-sm" onClick={onAddEntry}>
                <PlusIcon className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Добавить entry</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </CardHeader>
      <CardContent className={`${styles.panelContent} ${styles.panelContentFill}`}>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={entryIds} strategy={verticalListSortingStrategy}>
            <div className={styles.entriesScroll}>
              <ScrollArea className={styles.entriesList}>
                <div className={styles.entriesListInner}>
                  {entries.map((entry, index) => (
                    <EntryItem
                      key={entry.id}
                      id={entry.id}
                      isActive={index === selectedEntryIndex}
                      title={`Entry ${index + 1}`}
                      template={entry.template_name}
                      canRemove={canRemove}
                      onRemove={() => onRemoveEntry(index)}
                      onSelect={() => onSelectEntry(index)}
                    />
                  ))}
                  {entries.length === 0 && (
                    <div className={styles.entriesEmpty}>Добавьте первый entry, чтобы начать.</div>
                  )}
                </div>
              </ScrollArea>
            </div>
          </SortableContext>
        </DndContext>
      </CardContent>
    </Card>
  )
}

interface EntryItemProps {
  /**
   * Идентификатор entry для dnd-kit.
   */
  id: UniqueIdentifier
  /**
   * Признак активного entry.
   */
  isActive: boolean
  /**
   * Заголовок entry в списке.
   */
  title: string
  /**
   * Имя шаблона, привязанного к entry.
   */
  template: string
  /**
   * Возможность удаления entry.
   */
  canRemove: boolean
  /**
   * Коллбек выбора entry.
   */
  onSelect: () => void
  /**
   * Коллбек удаления entry.
   */
  onRemove: () => void
}

/**
 * Элемент списка entries с поддержкой drag-and-drop.
 */
function EntryItem({ id, isActive, title, template, canRemove, onSelect, onRemove }: EntryItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.7 : undefined,
  }

  return (
    <div
      ref={setNodeRef}
      className={isActive ? styles.entryItemActive : styles.entryItem}
      style={style}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onSelect()
        }
      }}
      {...attributes}
      {...listeners}
    >
      <div className={styles.entryContent}>
        <div className={styles.entryTitle}>{title}</div>
        <div className={styles.entryMeta}>
          Шаблон:
          {' '}
          {template}
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Удалить entry"
        disabled={!canRemove}
        onPointerDown={(event) => {
          event.stopPropagation()
        }}
        onClick={(event) => {
          event.stopPropagation()
          onRemove()
        }}
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  )
}
