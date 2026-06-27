import type { Var, VarRule } from '@ok/bdui-renderer'
import type { BuilderPropSchema } from '@/entities/builder'

import { ChevronDown, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import styles from './Builder.module.css'
import { PropField } from './PropField'

let mapEntrySeed = 0

/**
 * Генерирует уникальный идентификатор для записи маппинга.
 */
function createMapEntryId() {
  mapEntrySeed += 1
  return `map-entry-${mapEntrySeed}`
}

interface MapEntryMeta {
  _id: string
  key: string
  value: unknown
}

interface VarRuleEditorProps<T> {
  /**
   * Текущее правило.
   */
  value: VarRule<T>
  /**
   * Коллбек изменения правила.
   */
  onChange: (value: VarRule<T>) => void
  /**
   * Доступные переменные.
   */
  variables: Record<string, Var>
  /**
   * Схема свойства для рендера редактора значений map и default.
   */
  schema: BuilderPropSchema
  /**
   * ID для контрола.
   */
  id?: string
}

/**
 * Редактор для одного правила VarRule<T> (var, map, default).
 */
export function VarRuleEditor<T>({
  value,
  onChange,
  variables,
  schema,
  id,
}: VarRuleEditorProps<T>) {
  const variableNames = useMemo(() => Object.keys(variables), [variables])
  const selectedVar = value.var
  const map = useMemo(() => value.map ?? {}, [value.map])

  // Преобразуем map в массив с метаданными (_id для стабильных ключей)
  const mapEntries = useMemo<MapEntryMeta[]>(() => {
    return Object.entries(map).map(([key, val]) => {
      // Если значение - объект с _id, используем его; иначе создаём новый
      if (val && typeof val === 'object' && !Array.isArray(val) && '_id' in val && typeof val._id === 'string') {
        return {
          _id: val._id,
          key,
          value: val,
        }
      }
      return {
        _id: createMapEntryId(),
        key,
        value: val,
      }
    })
  }, [map])

  // Синхронизируем _id обратно в map, если они были сгенерированы
  const shouldSyncIds = mapEntries.some((entry) => {
    const currentValue = map[entry.key]
    return !currentValue || typeof currentValue !== 'object' || !('_id' in currentValue)
  })

  useEffect(() => {
    if (!shouldSyncIds) {
      return
    }

    const nextMap: Record<string, any> = {}
    mapEntries.forEach((entry) => {
      if (entry.value && typeof entry.value === 'object' && !Array.isArray(entry.value)) {
        nextMap[entry.key] = {
          ...entry.value,
          _id: entry._id,
        }
      }
      else {
        nextMap[entry.key] = {
          _id: entry._id,
          value: entry.value,
        }
      }
    })

    onChange({
      ...value,
      map: nextMap,
    })
  }, [shouldSyncIds, mapEntries, onChange, value, map])

  const handleVarChange = useCallback((varName: string) => {
    onChange({
      ...value,
      var: varName,
    })
  }, [onChange, value])

  const handleDefaultChange = useCallback((nextDefault: T) => {
    onChange({
      ...value,
      default: nextDefault,
    })
  }, [onChange, value])

  const handleMapKeyChange = useCallback((entryId: string, newKey: string) => {
    const entry = mapEntries.find(e => e._id === entryId)
    if (!entry || entry.key === newKey) {
      return
    }

    const nextMap = { ...map }
    delete nextMap[entry.key]
    nextMap[newKey] = entry.value as T

    onChange({
      ...value,
      map: nextMap,
    })
  }, [map, mapEntries, onChange, value])

  const handleMapValueChange = useCallback((key: string, nextValue: T) => {
    const entry = mapEntries.find(e => e.key === key)
    if (!entry) {
      return
    }

    const nextMap = {
      ...map,
      [key]: {
        _id: entry._id,
        value: nextValue,
      } as any,
    }

    onChange({
      ...value,
      map: nextMap,
    })
  }, [map, mapEntries, onChange, value])

  const handleAddMapping = useCallback(() => {
    const nextKey = `value_${mapEntries.length + 1}`
    const newId = createMapEntryId()
    const nextMap = {
      ...map,
      [nextKey]: {
        _id: newId,
        value: undefined,
      } as any,
    }

    onChange({
      ...value,
      map: nextMap,
    })
  }, [map, mapEntries.length, onChange, value])

  const handleRemoveMapping = useCallback((key: string) => {
    const nextMap = { ...map }
    delete nextMap[key]

    onChange({
      ...value,
      map: nextMap,
    })
  }, [map, onChange, value])

  return (
    <div className={styles.varRuleEditor}>
      <div className={styles.field}>
        <Label htmlFor={`${id}-var`}>Переменная</Label>
        <Select value={selectedVar} onValueChange={handleVarChange}>
          <SelectTrigger id={`${id}-var`}>
            <SelectValue placeholder="Выберите переменную" />
          </SelectTrigger>
          <SelectContent>
            {variableNames.length > 0
              ? variableNames.map(varName => (
                  <SelectItem key={varName} value={varName}>
                    {varName}
                    {' '}
                    (
                    {variables[varName]?.type ?? 'unknown'}
                    )
                  </SelectItem>
                ))
              : (
                  <SelectItem value="__empty" disabled>
                    Нет доступных переменных
                  </SelectItem>
                )}
          </SelectContent>
        </Select>
      </div>

      <div className={styles.field}>
        <Collapsible defaultOpen={false}>
          <div className={styles.fieldHeader}>
            <CollapsibleTrigger asChild>
              <button type="button" className={styles.varRuleTrigger}>
                <Label className={styles.varRuleLabel}>Маппинг значений</Label>
                <ChevronDown className={styles.varRuleChevron} />
              </button>
            </CollapsibleTrigger>
            <Button type="button" size="sm" variant="outline" onClick={handleAddMapping}>
              Добавить маппинг
            </Button>
          </div>
          <CollapsibleContent>
            <div className={styles.mapList}>
              {mapEntries.map((entry) => {
                // Извлекаем реальное значение (без метаданных _id)
                const actualValue = entry.value && typeof entry.value === 'object' && !Array.isArray(entry.value) && 'value' in entry.value
                  ? (entry.value as any).value
                  : entry.value

                return (
                  <div key={entry._id} className={styles.mapEntry}>
                    <div className={styles.mapKey}>
                      <Label htmlFor={`${id}-map-key-${entry._id}`}>Ключ</Label>
                      <Input
                        id={`${id}-map-key-${entry._id}`}
                        value={entry.key}
                        onChange={event => handleMapKeyChange(entry._id, event.target.value)}
                      />
                    </div>
                    <div className={styles.mapValue}>
                      <Label htmlFor={`${id}-map-value-${entry._id}`}>Значение</Label>
                      <PropField
                        schema={schema}
                        value={actualValue}
                        onChange={(_, nextValue) => handleMapValueChange(entry.key, nextValue as T)}
                        variables={variables}
                        nestingLevel={1}
                      />
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => handleRemoveMapping(entry.key)}
                      className={styles.mapRemove}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )
              })}
              {mapEntries.length === 0 && (
                <div className={styles.inspectorHint}>
                  Добавьте маппинг для связи значений переменной со значениями свойства.
                </div>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>

      <div className={styles.field}>
        <Label htmlFor={`${id}-default`}>Значение по умолчанию</Label>
        <PropField
          schema={schema}
          value={value.default}
          onChange={(_, nextValue) => handleDefaultChange(nextValue as T)}
          variables={variables}
          nestingLevel={1}
        />
      </div>
    </div>
  )
}
