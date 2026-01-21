import type { Var } from '@ok/bdui-renderer'
import type { ChangeEvent } from 'react'
import type { VarMode } from '../lib/varUtils'

import type { BuilderPropSchema } from '@/entities/builder'
import { ChevronDown, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { convertToVarMode, detectVarMode } from '../lib/varUtils'
import styles from './Builder.module.css'
import { FieldByVarEditor } from './FieldByVarEditor'
import { InterpolationEditor } from './InterpolationEditor'
import { VarModeSelector } from './VarModeSelector'
import { VarRuleEditor } from './VarRuleEditor'

let shadowIdSeed = 0

/**
 * Генерирует устойчивый идентификатор для ShadowBox.
 */
function createShadowId() {
  shadowIdSeed += 1
  return `shadow-${shadowIdSeed}`
}

interface PropFieldProps {
  /**
   * Схема описания свойства.
   */
  schema: BuilderPropSchema
  /**
   * Текущее значение свойства.
   */
  value: unknown
  /**
   * Коллбек изменения значения свойства.
   */
  onChange: (key: string, value: unknown) => void
  /**
   * Доступные переменные для привязки.
   */
  variables?: Record<string, Var>
  /**
   * Уровень вложенности (для отступов).
   */
  nestingLevel?: number
}

/**
 * Универсальное поле редактирования для инспектора.
 */
export function PropField({ schema, value, onChange, variables = {}, nestingLevel = 0 }: PropFieldProps) {
  const fieldId = `prop-${schema.key}`
  const descriptionId = `${fieldId}-description`
  const jsonDefault = schema.control === 'json' ? formatJsonValue(value) : ''
  const [jsonText, setJsonText] = useState(jsonDefault)

  // Определяем текущий режим редактирования
  const varMode = detectVarMode(value)
  const hasVariables = Object.keys(variables).length > 0

  const handleVarModeChange = (nextMode: VarMode) => {
    const nextValue = convertToVarMode(value, nextMode, variables)
    onChange(schema.key, nextValue)
  }

  const handleTextChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onChange(schema.key, event.target.value)
  }

  const handleNumberChange = (event: ChangeEvent<HTMLInputElement>) => {
    const rawValue = event.target.value
    if (rawValue === '') {
      onChange(schema.key, undefined)
      return
    }

    const parsed = Number(rawValue)
    if (!Number.isFinite(parsed)) {
      onChange(schema.key, undefined)
      return
    }

    onChange(schema.key, parsed)
  }

  /**
   * Обновляет вложенное поле в групповой структуре и чистит пустые значения.
   */
  const handleGroupChange = (key: string, nextValue: unknown) => {
    const currentValue = value && typeof value === 'object' && !Array.isArray(value)
      ? { ...value as Record<string, unknown> }
      : {}
    if (nextValue === undefined) {
      delete currentValue[key]
    }
    else {
      currentValue[key] = nextValue
    }

    const hasValues = Object.values(currentValue).some(entryValue => entryValue !== undefined)
    onChange(schema.key, hasValues ? currentValue : undefined)
  }

  const colorValue = normalizeColorValue(value)

  /**
   * Обновляет значение ColorField по ключу light/dark.
   */
  const handleColorChange = (key: 'light' | 'dark', nextValue: string) => {
    if (!colorValue) {
      return
    }

    const nextColor = { ...colorValue }
    if (nextValue.trim() === '') {
      delete nextColor[key]
    }
    else {
      nextColor[key] = nextValue
    }

    if (!nextColor.light && !nextColor.dark) {
      onChange(schema.key, undefined)
      return
    }

    onChange(schema.key, nextColor)
  }

  const sizeValue = schema.control === 'size' && value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
  const sizeOptions = schema.control === 'size' && schema.options?.length
    ? schema.options
    : [
        { value: 'floating', label: 'floating' },
        { value: 'wrap_content', label: 'wrap_content' },
        { value: 'fixed', label: 'fixed' },
      ]
  const sizeType = typeof sizeValue?.type === 'string'
    ? String(sizeValue.type)
    : String(sizeOptions[0]?.value ?? 'fixed')

  /**
   * Обновляет тип размера и сбрасывает/инициализирует зависимые поля.
   */
  const handleSizeTypeChange = (nextType: string) => {
    if (!nextType) {
      onChange(schema.key, undefined)
      return
    }

    if (nextType === 'fixed') {
      onChange(schema.key, {
        type: 'fixed',
        value: typeof sizeValue?.value === 'number' ? sizeValue.value : 0,
      })
      return
    }

    onChange(schema.key, {
      type: nextType,
      compression_priority: typeof sizeValue?.compression_priority === 'number'
        ? sizeValue.compression_priority
        : undefined,
    })
  }

  /**
   * Обновляет числовые параметры SizeSpec.
   */
  const handleSizeFieldChange = (nextValue: number | undefined) => {
    const nextSize = {
      type: sizeType,
    } as Record<string, unknown>

    if (sizeType === 'fixed') {
      nextSize.value = typeof nextValue === 'number' ? nextValue : 0
    }
    else if (typeof nextValue === 'number') {
      nextSize.compression_priority = nextValue
    }

    onChange(schema.key, nextSize)
  }

  const rawShadowItems = schema.control === 'shadow' && Array.isArray(value)
    ? value.filter(item => item && typeof item === 'object') as Array<Record<string, unknown>>
    : []
  const shadowItems = rawShadowItems.map((item) => {
    if (typeof item._id === 'string' && item._id.length > 0) {
      return item
    }

    return {
      ...item,
      _id: createShadowId(),
    }
  })
  const shouldSyncShadowIds = shadowItems.some((item, index) => item._id !== rawShadowItems[index]?._id)

  useEffect(() => {
    if (schema.control !== 'shadow' || !shouldSyncShadowIds) {
      return
    }

    onChange(schema.key, shadowItems)
  }, [schema.control, schema.key, onChange, shadowItems, shouldSyncShadowIds])

  /**
   * Добавляет новую тень со стартовыми значениями.
   */
  const handleShadowAdd = () => {
    const nextShadow = {
      _id: createShadowId(),
      mode: 'outset',
      x: 0,
      y: 0,
      blur: 0,
      spread: 0,
      color: {
        light: '#000000',
        dark: '#000000',
      },
    }
    const nextValue = [...shadowItems, nextShadow]
    onChange(schema.key, nextValue)
  }

  /**
   * Удаляет тень из списка по индексу.
   */
  const handleShadowRemove = (index: number) => {
    const nextValue = shadowItems.filter((_, itemIndex) => itemIndex !== index)
    onChange(schema.key, nextValue.length > 0 ? nextValue : undefined)
  }

  /**
   * Обновляет одно поле тени по индексу.
   */
  const handleShadowFieldChange = (index: number, field: string, nextValue: unknown) => {
    const nextItems = shadowItems.map((item, itemIndex) => {
      if (itemIndex !== index) {
        return item
      }

      return {
        ...item,
        [field]: nextValue,
      }
    })
    onChange(schema.key, nextItems)
  }

  /**
   * Обновляет цвет тени по ключам light/dark.
   */
  const handleShadowColorChange = (index: number, key: 'light' | 'dark', nextValue: string) => {
    const nextItems = shadowItems.map((item, itemIndex) => {
      if (itemIndex !== index) {
        return item
      }

      const currentColor = normalizeColorValue(item.color)
      const nextColor = { ...currentColor }
      if (nextValue.trim() === '') {
        delete nextColor[key]
      }
      else {
        nextColor[key] = nextValue
      }

      return {
        ...item,
        color: nextColor,
      }
    })
    onChange(schema.key, nextItems)
  }

  const handleJsonChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const rawValue = event.target.value
    setJsonText(rawValue)
    if (rawValue.trim() === '') {
      onChange(schema.key, undefined)
      return
    }

    try {
      const parsed = JSON.parse(rawValue)
      onChange(schema.key, parsed)
    }
    catch {

    }
  }

  const renderColorRow = (
    idSuffix: string,
    label: string,
    value: string,
    onValueChange: (nextValue: string) => void,
  ) => {
    return (
      <div className={styles.colorRow}>
        <Input
          id={`${fieldId}-${idSuffix}-picker`}
          type="color"
          value={value || '#000000'}
          aria-describedby={descriptionId}
          onChange={event => onValueChange(event.target.value)}
          className={styles.colorPicker}
        />
        <Input
          id={`${fieldId}-${idSuffix}-text`}
          value={value}
          placeholder={label.toLowerCase()}
          aria-describedby={descriptionId}
          onChange={event => onValueChange(event.target.value)}
          className={styles.colorText}
        />
      </div>
    )
  }

  // Рендерим редакторы переменных, если режим не статический
  if (hasVariables && varMode !== 'static') {
    return (
      <div className={styles.field} style={{ paddingLeft: nestingLevel > 0 ? `${nestingLevel * 16}px` : undefined }}>
        <Collapsible defaultOpen={nestingLevel === 0}>
          <CollapsibleTrigger asChild>
            <button type="button" className={styles.propFieldTrigger}>
              <Label className={styles.propFieldLabel}>{schema.label}</Label>
              <ChevronDown className={styles.propFieldChevron} />
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className={styles.fieldHeader}>
              <p id={descriptionId} className={styles.fieldDescription}>{schema.description}</p>
            </div>
            <div className={styles.varModeRow}>
              <Label className={styles.varModeLabel} htmlFor={`${fieldId}-varMode`}>
                Режим редактирования
              </Label>
              <VarModeSelector
                id={`${fieldId}-varMode`}
                mode={varMode}
                onChange={handleVarModeChange}
              />
            </div>
            <div className={styles.fieldControl}>
              {varMode === 'interpolation' && (
                <InterpolationEditor
                  id={fieldId}
                  value={typeof value === 'string' ? value : ''}
                  onChange={nextValue => onChange(schema.key, nextValue)}
                  variables={variables}
                  placeholder={schema.placeholder}
                />
              )}
              {varMode === 'mapping' && (
                <VarRuleEditor
                  id={fieldId}
                  value={value as any}
                  onChange={nextValue => onChange(schema.key, nextValue)}
                  variables={variables}
                  schema={schema}
                />
              )}
              {varMode === 'array' && (
                <FieldByVarEditor
                  id={fieldId}
                  value={value as any}
                  onChange={nextValue => onChange(schema.key, nextValue)}
                  variables={variables}
                  schema={schema}
                />
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    )
  }

  return (
    <div className={styles.field} style={{ paddingLeft: nestingLevel > 0 ? `${nestingLevel * 16}px` : undefined }}>
      <Collapsible defaultOpen={nestingLevel === 0}>
        <CollapsibleTrigger asChild>
          <button type="button" className={styles.propFieldTrigger}>
            <Label className={styles.propFieldLabel}>{schema.label}</Label>
            <ChevronDown className={styles.propFieldChevron} />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className={styles.fieldHeader}>
            <p id={descriptionId} className={styles.fieldDescription}>{schema.description}</p>
          </div>
          {hasVariables && (
            <div className={styles.varModeRow}>
              <Label className={styles.varModeLabel} htmlFor={`${fieldId}-varMode`}>
                Режим редактирования
              </Label>
              <VarModeSelector
                id={`${fieldId}-varMode`}
                mode={varMode}
                onChange={handleVarModeChange}
              />
            </div>
          )}
          <div className={styles.fieldControl}>
            {schema.control === 'text' && (
              <Input
                id={fieldId}
                value={typeof value === 'string' ? value : ''}
                placeholder={schema.placeholder}
                aria-describedby={descriptionId}
                onChange={handleTextChange}
              />
            )}
            {schema.control === 'textarea' && (
              <Textarea
                id={fieldId}
                value={typeof value === 'string' ? value : ''}
                placeholder={schema.placeholder}
                aria-describedby={descriptionId}
                onChange={handleTextChange}
              />
            )}
            {schema.control === 'number' && (
              <Input
                id={fieldId}
                type="number"
                value={typeof value === 'number' ? value : ''}
                min={schema.min}
                max={schema.max}
                step={schema.step}
                aria-describedby={descriptionId}
                onChange={handleNumberChange}
              />
            )}
            {schema.control === 'boolean' && (
              <div className={styles.switchRow}>
                <Switch
                  id={fieldId}
                  checked={Boolean(value)}
                  aria-describedby={descriptionId}
                  onCheckedChange={(checked: boolean) => onChange(schema.key, checked)}
                />
                <span className={styles.switchLabel}>{value ? 'Да' : 'Нет'}</span>
              </div>
            )}
            {schema.control === 'select' && (() => {
              const options = schema.options ?? []
              const isDisabled = options.length === 0
              const currentValue = typeof value === 'string' ? value : String(schema.defaultValue ?? '')

              return (
                <Select
                  value={isDisabled ? '' : currentValue}
                  onValueChange={(nextValue: string) => onChange(schema.key, nextValue)}
                  disabled={isDisabled}
                >
                  <SelectTrigger id={fieldId} disabled={isDisabled} aria-describedby={descriptionId}>
                    <SelectValue placeholder={isDisabled ? 'Нет доступных вариантов' : (schema.placeholder ?? 'Выберите значение')} />
                  </SelectTrigger>
                  <SelectContent>
                    {options.length > 0
                      ? options.map(option => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))
                      : (
                          <SelectItem value="__empty" disabled>
                            Нет вариантов
                          </SelectItem>
                        )}
                  </SelectContent>
                </Select>
              )
            })()}
            {schema.control === 'group' && (
              <div className={styles.fieldGroup}>
                <Collapsible defaultOpen={false}>
                  <CollapsibleTrigger asChild>
                    <button
                      type="button"
                      className={styles.fieldGroupHeader}
                    >
                      <span className={styles.fieldGroupTitle}>{schema.label}</span>
                      <ChevronDown className={styles.fieldGroupIcon} />
                    </button>
                  </CollapsibleTrigger>

                  <CollapsibleContent className={styles.fieldGroupContent}>
                    {(schema.fields ?? []).map(field => (
                      <PropField
                        key={`${schema.key}-${field.key}`}
                        schema={field}
                        value={value && typeof value === 'object' && !Array.isArray(value)
                          ? (value as Record<string, unknown>)[field.key]
                          : undefined}
                        onChange={handleGroupChange}
                        variables={variables}
                        nestingLevel={nestingLevel + 1}
                      />
                    ))}
                  </CollapsibleContent>
                </Collapsible>
              </div>
            )}
            {schema.control === 'color' && (
              <div className={styles.colorFields}>
                {renderColorRow('light', 'Light', colorValue.light ?? '', nextValue => handleColorChange('light', nextValue))}
                {renderColorRow('dark', 'Dark', colorValue.dark ?? '', nextValue => handleColorChange('dark', nextValue))}
              </div>
            )}
            {schema.control === 'size' && (
              <div className={styles.sizeFields}>
                <Select value={sizeType} onValueChange={handleSizeTypeChange}>
                  <SelectTrigger id={`${fieldId}-type`} aria-describedby={descriptionId}>
                    <SelectValue placeholder="Выберите тип размера" />
                  </SelectTrigger>
                  <SelectContent>
                    {sizeOptions.map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {sizeType === 'fixed' && (
                  <Input
                    id={`${fieldId}-value`}
                    type="number"
                    value={typeof sizeValue?.value === 'number' ? sizeValue.value : 0}
                    aria-describedby={descriptionId}
                    onChange={(event) => {
                      const rawValue = event.target.value
                      if (rawValue === '') {
                        handleSizeFieldChange(undefined)
                        return
                      }
                      const parsed = Number(rawValue)
                      handleSizeFieldChange(Number.isFinite(parsed) ? parsed : undefined)
                    }}
                  />
                )}
                {sizeType !== 'fixed' && (
                  <Input
                    id={`${fieldId}-compression`}
                    type="number"
                    value={typeof sizeValue?.compression_priority === 'number' ? sizeValue.compression_priority : ''}
                    placeholder="compression priority"
                    aria-describedby={descriptionId}
                    onChange={(event) => {
                      const rawValue = event.target.value
                      if (rawValue === '') {
                        handleSizeFieldChange(undefined)
                        return
                      }
                      const parsed = Number(rawValue)
                      handleSizeFieldChange(Number.isFinite(parsed) ? parsed : undefined)
                    }}
                  />
                )}
              </div>
            )}
            {schema.control === 'shadow' && (
              <div className={styles.shadowFields}>
                <div className={styles.shadowActions}>
                  <Button size="sm" variant="outline" onClick={handleShadowAdd}>
                    Добавить тень
                  </Button>
                </div>
                <div className={styles.shadowList}>
                  {shadowItems.map((item, index) => {
                    return (
                      <div key={String(item._id)} className={styles.shadowItem}>
                        <Collapsible defaultOpen={false}>
                          <div className={styles.shadowHeader}>
                            <CollapsibleTrigger asChild>
                              <button type="button" className={styles.shadowTrigger}>
                                <div className={styles.shadowTitle}>
                                  Тень
                                  {' '}
                                  {index + 1}
                                </div>
                                <ChevronDown className={styles.shadowChevron} />
                              </button>
                            </CollapsibleTrigger>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              onClick={() => handleShadowRemove(index)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                          <CollapsibleContent className={styles.shadowContent}>
                            <div className={styles.shadowGrid}>
                              <div className={styles.shadowField}>
                                <Label className={styles.shadowLabel} htmlFor={`${fieldId}-mode-${index}`}>
                                  Режим
                                </Label>
                                <Select
                                  value={typeof item.mode === 'string' ? item.mode : 'outset'}
                                  onValueChange={(nextValue) => {
                                    handleShadowFieldChange(index, 'mode', nextValue)
                                  }}
                                >
                                  <SelectTrigger id={`${fieldId}-mode-${index}`}>
                                    <SelectValue placeholder="Тип" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="outset">Outset</SelectItem>
                                    <SelectItem value="inset">Inset</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className={styles.shadowField}>
                                <Label className={styles.shadowLabel} htmlFor={`${fieldId}-x-${index}`}>
                                  Смещение X
                                </Label>
                                <Input
                                  id={`${fieldId}-x-${index}`}
                                  type="number"
                                  value={typeof item.x === 'number' ? item.x : 0}
                                  onChange={(event) => {
                                    const parsed = Number(event.target.value)
                                    handleShadowFieldChange(index, 'x', Number.isFinite(parsed) ? parsed : 0)
                                  }}
                                />
                              </div>
                              <div className={styles.shadowField}>
                                <Label className={styles.shadowLabel} htmlFor={`${fieldId}-y-${index}`}>
                                  Смещение Y
                                </Label>
                                <Input
                                  id={`${fieldId}-y-${index}`}
                                  type="number"
                                  value={typeof item.y === 'number' ? item.y : 0}
                                  onChange={(event) => {
                                    const parsed = Number(event.target.value)
                                    handleShadowFieldChange(index, 'y', Number.isFinite(parsed) ? parsed : 0)
                                  }}
                                />
                              </div>
                              <div className={styles.shadowField}>
                                <Label className={styles.shadowLabel} htmlFor={`${fieldId}-blur-${index}`}>
                                  Размытие
                                </Label>
                                <Input
                                  id={`${fieldId}-blur-${index}`}
                                  type="number"
                                  value={typeof item.blur === 'number' ? item.blur : 0}
                                  onChange={(event) => {
                                    const parsed = Number(event.target.value)
                                    handleShadowFieldChange(index, 'blur', Number.isFinite(parsed) ? parsed : 0)
                                  }}
                                />
                              </div>
                              <div className={styles.shadowField}>
                                <Label className={styles.shadowLabel} htmlFor={`${fieldId}-spread-${index}`}>
                                  Рассеивание
                                </Label>
                                <Input
                                  id={`${fieldId}-spread-${index}`}
                                  type="number"
                                  value={typeof item.spread === 'number' ? item.spread : 0}
                                  onChange={(event) => {
                                    const parsed = Number(event.target.value)
                                    handleShadowFieldChange(index, 'spread', Number.isFinite(parsed) ? parsed : 0)
                                  }}
                                />
                              </div>
                            </div>
                            <div className={styles.shadowColorFields}>
                              <div className={styles.shadowField}>
                                <Label className={styles.shadowLabel}>Цвет light</Label>
                                {renderColorRow(
                                  `shadow-${index}-light`,
                                  'Light',
                                  normalizeColorValue(item.color).light ?? '',
                                  nextValue => handleShadowColorChange(index, 'light', nextValue),
                                )}
                              </div>
                              <div className={styles.shadowField}>
                                <Label className={styles.shadowLabel}>Цвет dark</Label>
                                {renderColorRow(
                                  `shadow-${index}-dark`,
                                  'Dark',
                                  normalizeColorValue(item.color).dark ?? '',
                                  nextValue => handleShadowColorChange(index, 'dark', nextValue),
                                )}
                              </div>
                            </div>
                          </CollapsibleContent>
                        </Collapsible>
                      </div>
                    )
                  })}
                  {shadowItems.length === 0 && (
                    <div className={styles.inspectorHint}>
                      Добавьте тень, чтобы настроить параметры.
                    </div>
                  )}
                </div>
              </div>
            )}
            {schema.control === 'json' && (
              <Textarea
                id={fieldId}
                value={jsonText}
                placeholder={schema.placeholder ?? 'Введите JSON'}
                aria-describedby={descriptionId}
                onChange={handleJsonChange}
                className={styles.fieldJson}
              />
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}

/**
 * Форматирует значение для JSON-поля.
 */
function formatJsonValue(value: unknown) {
  if (value === undefined || value === null) {
    return ''
  }

  try {
    return JSON.stringify(value, null, 2)
  }
  catch {
    return ''
  }
}

/**
 * Нормализует значение цвета к объекту с ключами light/dark.
 */
function normalizeColorValue(value: unknown) {
  if (!value || typeof value !== 'object') {
    return { light: '', dark: '' }
  }

  const raw = value as Record<string, unknown>
  const light = typeof raw.light === 'string' ? raw.light : ''
  const dark = typeof raw.dark === 'string' ? raw.dark : ''
  return { light, dark }
}
