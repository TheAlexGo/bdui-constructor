import type { JsonValue } from '@/bdui/prerender'
import type { BuilderEntry, BuilderNode } from '@/entities/builder'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { collectTemplateNodeIds } from '@/entities/builder'
import styles from './Builder.module.css'
import { NewOverridesEditor } from './OverridesEditor'

interface EntryEditorProps {
  /**
   * Текущий entry для редактирования.
   */
  entry: BuilderEntry
  /**
   * Индекс entry.
   */
  entryIndex: number
  /**
   * Список доступных шаблонов.
   */
  templates: string[]
  /**
   * Обработчик изменения entry.
   */
  onUpdate: (entryIndex: number, nextEntry: BuilderEntry) => void
  /**
   * Server Data (mock payload).
   */
  serverData?: Record<string, JsonValue>
  /**
   * Server Vars.
   */
  serverVars?: Record<string, JsonValue>
  /**
   * Все шаблоны (для извлечения node IDs).
   */
  allTemplates?: Record<string, BuilderNode>
}

/**
 * Редактор Entry с поддержкой серверных директив.
 */
export function EntryEditor({
  entry,
  entryIndex,
  templates,
  onUpdate,
  serverData = {},
  serverVars = {},
  allTemplates = {},
}: EntryEditorProps) {
  const [showCondition, setShowCondition] = useState(!!entry['@condition'])
  const [showOverrides, setShowOverrides] = useState(false)

  const handleTemplateChange = (value: string) => {
    onUpdate(entryIndex, {
      ...entry,
      template_name: value,
    })
  }

  const handleConditionChange = (value: string) => {
    const next = { ...entry }
    if (value.trim()) {
      next['@condition'] = value.trim()
    }
    else {
      delete next['@condition']
    }
    onUpdate(entryIndex, next)
  }

  const handleToggleCondition = () => {
    if (showCondition) {
      // Удаляем @condition
      const next = { ...entry }
      delete next['@condition']
      onUpdate(entryIndex, next)
    }
    setShowCondition(!showCondition)
  }

  const handleAddOverride = () => {
    setShowOverrides(true)
  }

  const handleCancelOverrides = () => {
    setShowOverrides(false)
  }

  // Подсчитываем количество overrides
  const overridesCount = Object.keys(entry).filter(
    key => key !== 'template_name' && key !== 'id' && key !== '@condition',
  ).length

  // Извлекаем доступные node IDs из текущего шаблона
  const availableNodeIds = useMemo(() => {
    const template = allTemplates[entry.template_name]
    if (!template) {
      return []
    }
    return Array.from(collectTemplateNodeIds(template))
  }, [allTemplates, entry.template_name])

  return (
    <div className={styles.entryEditor}>
      <div className={styles.entriesField}>
        <div className={styles.entriesLabel}>
          Entry
          {' '}
          {entryIndex + 1}
        </div>
      </div>

      <div className={styles.entriesField}>
        <Label htmlFor="entry-template">Шаблон</Label>
        <Select
          value={entry.template_name}
          onValueChange={handleTemplateChange}
        >
          <SelectTrigger id="entry-template">
            <SelectValue placeholder="Выберите шаблон" />
          </SelectTrigger>
          <SelectContent>
            {templates.map(template => (
              <SelectItem key={template} value={template}>
                {template}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className={styles.entriesField}>
        <div className={styles.fieldHeader}>
          <Label>@condition (Server)</Label>
          <Button
            onClick={handleToggleCondition}
            size="sm"
            variant={showCondition ? 'destructive' : 'outline'}
          >
            {showCondition ? 'Удалить' : 'Добавить'}
          </Button>
        </div>
        {showCondition && (
          <div>
            <Input
              value={(entry['@condition'] as string) || ''}
              onChange={e => handleConditionChange(e.target.value)}
              placeholder="has_header_top"
            />
            <div className={styles.fieldHint}>
              Условие для отображения entry. Примеры: has_header, !is_hidden, @is_premium
            </div>
          </div>
        )}
      </div>

      <div className={styles.entriesField}>
        <div className={styles.fieldHeader}>
          <Label>Overrides (Server)</Label>
          <div className={styles.fieldActions}>
            {overridesCount > 0 && (
              <span className={styles.overridesCount}>
                {overridesCount}
                {' '}
                override
                {overridesCount > 1 ? 's' : ''}
              </span>
            )}
            <Button
              onClick={handleAddOverride}
              size="sm"
              variant="outline"
            >
              {overridesCount > 0 ? 'Редактировать' : 'Добавить'}
            </Button>
          </div>
        </div>
        <div className={styles.fieldHint}>
          Overrides узлов шаблона с серверными директивами (@if, @foreach, @refs и т.д.)
        </div>
      </div>

      {showOverrides && (
        <div className={styles.overridesEditor}>
          <Label>Overrides Editor</Label>

          <NewOverridesEditor
            overrides={
              Object.fromEntries(
                Object.entries(entry).filter(
                  ([key]) => key !== 'template_name' && key !== 'id' && key !== '@condition',
                ),
              ) as Record<string, JsonValue>
            }
            onChange={(newOverrides) => {
              const next: BuilderEntry = {
                id: entry.id,
                template_name: entry.template_name,
              }
              if (entry['@condition'])
                next['@condition'] = entry['@condition']

              for (const [key, val] of Object.entries(newOverrides)) {
                next[key] = val as any
              }
              onUpdate(entryIndex, next)
            }}
            availableNodeIds={availableNodeIds}
            autocompleteContext={{
              ctxKeys: [],
              serverDataKeys: Object.keys(serverData),
              serverVarsKeys: Object.keys(serverVars),
            }}
          />

          <div className={styles.overridesActions}>
            <Button onClick={handleCancelOverrides} size="sm" variant="outline">
              Close
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
