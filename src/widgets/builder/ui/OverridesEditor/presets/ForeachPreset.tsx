import type { AutocompleteContext, ForeachItemFieldConfig, ForeachItemTemplate, ForeachItemTemplateType, ForeachPresetConfig, ValueMode } from '../serverTypes'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { KeyAutocomplete } from '../KeyAutocomplete'
import styles from '../OverridesEditor.module.css'
import { FOREACH_ITEM_TEMPLATES } from '../serverTypes'

interface ForeachPresetProps {
  /**
   * Конфигурация пресета.
   */
  config: ForeachPresetConfig
  /**
   * Обработчик изменения конфигурации.
   */
  onChange: (config: ForeachPresetConfig) => void
  /**
   * Контекст автодополнения.
   */
  autocompleteContext: AutocompleteContext
}

/**
 * Пресет для настройки @foreach директивы.
 */
export function ForeachPreset({
  config,
  onChange,
  autocompleteContext,
}: ForeachPresetProps) {
  const [expandedField, setExpandedField] = useState<string | null>(null)
  const [editingFieldKey, setEditingFieldKey] = useState<string | null>(null)
  const [editedFieldName, setEditedFieldName] = useState('')

  const handleSourceKeyChange = (sourceKey: string) => {
    onChange({ ...config, sourceKey })
  }

  const handleTargetFieldChange = (targetField: string) => {
    onChange({ ...config, targetField })
  }

  const handleBaseTypeChange = (baseType: ForeachItemTemplateType) => {
    const templateInfo = FOREACH_ITEM_TEMPLATES[baseType]
    const fields: Record<string, ForeachItemFieldConfig> = {}

    Object.entries(templateInfo.defaultFields).forEach(([key, value]) => {
      fields[key] = {
        mode: 'literal' as ValueMode,
        value,
      }
    })

    onChange({
      ...config,
      itemTemplate: {
        baseType,
        fields,
      },
    })
  }

  const handleFieldChange = (fieldKey: string, fieldConfig: ForeachItemFieldConfig) => {
    onChange({
      ...config,
      itemTemplate: {
        ...config.itemTemplate,
        fields: {
          ...config.itemTemplate.fields,
          [fieldKey]: fieldConfig,
        },
      },
    })
  }

  const handleAddField = () => {
    const newFieldKey = `field_${Object.keys(config.itemTemplate.fields).length + 1}`
    onChange({
      ...config,
      itemTemplate: {
        ...config.itemTemplate,
        fields: {
          ...config.itemTemplate.fields,
          [newFieldKey]: {
            mode: 'literal',
            value: '',
          },
        },
      },
    })
  }

  const handleRemoveField = (fieldKey: string) => {
    const { [fieldKey]: _, ...rest } = config.itemTemplate.fields
    onChange({
      ...config,
      itemTemplate: {
        ...config.itemTemplate,
        fields: rest,
      },
    })
  }

  const handleStartEditFieldKey = (fieldKey: string) => {
    setEditingFieldKey(fieldKey)
    setEditedFieldName(fieldKey)
  }

  const handleSaveFieldKey = (oldKey: string) => {
    if (!editedFieldName || editedFieldName === oldKey || config.itemTemplate.fields[editedFieldName]) {
      setEditingFieldKey(null)
      return
    }

    const { [oldKey]: fieldConfig, ...rest } = config.itemTemplate.fields
    onChange({
      ...config,
      itemTemplate: {
        ...config.itemTemplate,
        fields: {
          ...rest,
          [editedFieldName]: fieldConfig,
        },
      },
    })
    setEditingFieldKey(null)
    setExpandedField(editedFieldName)
  }

  const handleCancelEdit = () => {
    setEditingFieldKey(null)
    setEditedFieldName('')
  }

  const baseTypeInfo = FOREACH_ITEM_TEMPLATES[config.itemTemplate.baseType]

  return (
    <div className={styles.presetContainer}>
      <div className={styles.presetSection}>
        <Label>Source Array</Label>
        <KeyAutocomplete
          value={config.sourceKey}
          onChange={handleSourceKeyChange}
          context={autocompleteContext}
          placeholder="Выберите массив из serverData"
        />
        <p className={styles.fieldHint}>
          Массив из serverData для итерации
        </p>
      </div>

      <div className={styles.presetSection}>
        <Label>Target Field</Label>
        <Input
          value={config.targetField}
          onChange={e => handleTargetFieldChange(e.target.value)}
          placeholder="items"
        />
        <p className={styles.fieldHint}>
          Целевое поле для результата (по умолчанию "items")
        </p>
      </div>

      <div className={styles.presetSection}>
        <Label>Item Template Type</Label>
        <Select
          value={config.itemTemplate.baseType}
          onValueChange={value => handleBaseTypeChange(value as ForeachItemTemplateType)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(FOREACH_ITEM_TEMPLATES).map(([key, info]) => (
              <SelectItem key={key} value={key}>
                <div>
                  <div>{info.label}</div>
                  <div className={styles.selectItemDesc}>{info.description}</div>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className={styles.fieldHint}>{baseTypeInfo.description}</p>
      </div>

      <div className={styles.presetSection}>
        <div className={styles.sectionHeader}>
          <Label>Item Template Fields</Label>
          <Button size="sm" variant="outline" onClick={handleAddField}>
            <Plus size={14} className="mr-2" />
            Добавить поле
          </Button>
        </div>

        <div className={styles.fieldsList}>
          {Object.entries(config.itemTemplate.fields).map(([fieldKey, fieldConfig]) => (
            <div key={fieldKey} className={styles.fieldItem}>
              <div className={styles.fieldHeader}>
                {editingFieldKey === fieldKey
                  ? (
                      <div style={{ display: 'flex', gap: '4px', flex: 1 }}>
                        <Input
                          value={editedFieldName}
                          onChange={e => setEditedFieldName(e.target.value)}
                          placeholder="Имя поля"
                          size={15}
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleSaveFieldKey(fieldKey)
                            }
                            else if (e.key === 'Escape') {
                              handleCancelEdit()
                            }
                          }}
                        />
                        <Button size="sm" onClick={() => handleSaveFieldKey(fieldKey)}>
                          ✓
                        </Button>
                        <Button size="sm" variant="ghost" onClick={handleCancelEdit}>
                          ×
                        </Button>
                      </div>
                    )
                  : (
                      <span
                        className={styles.fieldKey}
                        onClick={() => handleStartEditFieldKey(fieldKey)}
                        style={{ cursor: 'pointer' }}
                        title="Кликните для редактирования"
                      >
                        {fieldKey}
                      </span>
                    )}
                <div className={styles.fieldActions}>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setExpandedField(expandedField === fieldKey ? null : fieldKey)}
                  >
                    {expandedField === fieldKey ? 'Свернуть' : 'Развернуть'}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleRemoveField(fieldKey)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>

              {expandedField === fieldKey && (
                <FieldEditor
                  fieldKey={fieldKey}
                  fieldConfig={fieldConfig}
                  onChange={newConfig => handleFieldChange(fieldKey, newConfig)}
                  autocompleteContext={autocompleteContext}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className={styles.presetSection}>
        <Label>JSON Preview (Read-only)</Label>
        <Textarea
          value={JSON.stringify({
            '@foreach': [
              config.sourceKey,
              config.targetField,
              buildItemTemplateObject(config.itemTemplate),
            ],
          }, null, 2)}
          readOnly
          rows={10}
          className={styles.jsonPreview}
        />
      </div>
    </div>
  )
}

interface FieldEditorProps {
  fieldKey: string
  fieldConfig: ForeachItemFieldConfig
  onChange: (config: ForeachItemFieldConfig) => void
  autocompleteContext: AutocompleteContext
}

/**
 * Редактор конфигурации отдельного поля в item template.
 */
function FieldEditor({
  fieldConfig,
  onChange,
  autocompleteContext,
}: FieldEditorProps) {
  const handleModeChange = (mode: ValueMode) => {
    let newValue = fieldConfig.value

    // Инициализация значения в зависимости от режима
    if (mode === 'ref') {
      newValue = ''
    }
    else if (mode === 'interpolated') {
      newValue = ''
    }
    else if (mode === 'map') {
      newValue = { var: '', map: {}, default: '' }
    }

    onChange({ mode, value: newValue })
  }

  const handleValueChange = (value: any) => {
    onChange({ ...fieldConfig, value })
  }

  return (
    <div className={styles.fieldEditor}>
      <div className={styles.fieldRow}>
        <Label>Value Mode</Label>
        <Select
          value={fieldConfig.mode}
          onValueChange={value => handleModeChange(value as ValueMode)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="literal">Literal</SelectItem>
            <SelectItem value="ref">Reference (@ref)</SelectItem>
            <SelectItem value="interpolated">Interpolated ($$@var$$)</SelectItem>
            <SelectItem value="map">Map (var, map, default)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {fieldConfig.mode === 'literal' && (
        <div className={styles.fieldRow}>
          <Label>Value</Label>
          <Textarea
            value={JSON.stringify(fieldConfig.value, null, 2)}
            onChange={(e) => {
              try {
                handleValueChange(JSON.parse(e.target.value))
              }
              catch {
                // Игнорируем невалидный JSON
              }
            }}
            rows={3}
            className={styles.jsonInput}
          />
        </div>
      )}

      {fieldConfig.mode === 'ref' && (
        <div className={styles.fieldRow}>
          <Label>Reference Key (from ctx)</Label>
          <KeyAutocomplete
            value={typeof fieldConfig.value === 'string' ? fieldConfig.value.replace('@', '') : ''}
            onChange={key => handleValueChange(`@${key}`)}
            context={{
              ctxKeys: autocompleteContext.ctxKeys,
              serverDataKeys: [],
              serverVarsKeys: [],
            }}
            placeholder="Выберите поле из ctx"
          />
        </div>
      )}

      {fieldConfig.mode === 'interpolated' && (
        <div className={styles.fieldRow}>
          <Label>Variable Key (from ctx)</Label>
          <KeyAutocomplete
            value={
              typeof fieldConfig.value === 'string'
                ? fieldConfig.value.replace(/^\$\$@/, '').replace(/\$\$$/, '')
                : ''
            }
            onChange={key => handleValueChange(`$$@${key}$$`)}
            context={{
              ctxKeys: autocompleteContext.ctxKeys,
              serverDataKeys: [],
              serverVarsKeys: [],
            }}
            placeholder="Выберите переменную из ctx"
          />
        </div>
      )}

      {fieldConfig.mode === 'map' && (
        <div className={styles.fieldRow}>
          <Label>Map Configuration</Label>
          <Textarea
            value={JSON.stringify(fieldConfig.value, null, 2)}
            onChange={(e) => {
              try {
                handleValueChange(JSON.parse(e.target.value))
              }
              catch {
                // Игнорируем невалидный JSON
              }
            }}
            rows={5}
            className={styles.jsonInput}
          />
          <p className={styles.fieldHint}>
            Формат:
            {' '}
            {'{ "var": "key", "map": { "value1": "result1" }, "default": "..." }'}
          </p>
        </div>
      )}
    </div>
  )
}

/**
 * Построение объекта item template для JSON.
 */
function buildItemTemplateObject(template: ForeachItemTemplate): Record<string, any> {
  const result: Record<string, any> = {}

  Object.entries(template.fields).forEach(([key, config]) => {
    result[key] = config.value
  })

  return result
}
