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
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import styles from './Builder.module.css'

/**
 * Создает стабильный id для entries, у которых он отсутствует.
 */
function createFallbackEntryId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }

  return `entry-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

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
  const [entryIdMap] = useState(() => new WeakMap<BuilderEntry, string>())
  const entryIds = entries.map((entry) => {
    if (entry.id) {
      return entry.id
    }

    const existing = entryIdMap.get(entry)
    if (existing) {
      return existing
    }

    const nextId = createFallbackEntryId()
    entryIdMap.set(entry, nextId)
    return nextId
  })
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
        <CardTitle>Entries</CardTitle>
        <CardDescription>Создавайте и упорядочивайте варианты рендера.</CardDescription>
      </CardHeader>
      <CardContent className={`${styles.panelContent} ${styles.panelContentFill}`}>
        <div className={styles.entriesActions}>
          <Button size="sm" onClick={onAddEntry}>
            Добавить entry
          </Button>
        </div>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={entryIds} strategy={verticalListSortingStrategy}>
            <div className={styles.entriesScroll}>
              <ScrollArea className={styles.entriesList}>
                <div className={styles.entriesListInner}>
                  {entries.map((entry, index) => (
                    <EntryItem
                      key={entryIds[index]}
                      id={entryIds[index]}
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
  const { onKeyDown: onDndKeyDown, ...dndListeners } = listeners ?? {}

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

        onDndKeyDown?.(event)
      }}
      {...attributes}
      {...dndListeners}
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
