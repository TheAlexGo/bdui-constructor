/* eslint-disable no-alert */
import type { AutocompleteContext, DirectivePresetType, PresetConfig } from './serverTypes'
import type { JsonValue } from '@/bdui/prerender'
import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import styles from './OverridesEditor.module.css'
import { ForeachPreset, IfCtxPreset, IfPreset, InterpolationPreset, MapPreset, ReferencePreset } from './presets'
import { isNodeLevelDirective } from './serverTypes'

interface OverridePropertyEditorProps {
  /**
   * ID узла.
   */
  nodeId: string
  /**
   * Свойства узла.
   */
  properties: Record<string, JsonValue>
  /**
   * Обработчик изменения свойств.
   */
  onChange: (properties: Record<string, JsonValue>) => void
  /**
   * Контекст автодополнения.
   */
  autocompleteContext: AutocompleteContext
}

/**
 * Редактор свойств отдельного node с поддержкой пресетов директив.
 */
export function OverridePropertyEditor({
  nodeId,
  properties,
  onChange,
  autocompleteContext,
}: OverridePropertyEditorProps) {
  // Разделяем node-level директивы и обычные свойства
  const nodeLevelDirectives = Object.keys(properties).filter(isNodeLevelDirective)
  const regularProperties = Object.keys(properties).filter(key => !isNodeLevelDirective(key))

  const [selectedProperty, setSelectedProperty] = useState<string | null>(null)
  const [newPropertyKey, setNewPropertyKey] = useState('')
  const [showPresetPicker, setShowPresetPicker] = useState(false)

  // Стабилизация selectedProperty при изменении properties
  useEffect(() => {
    const allKeys = [...nodeLevelDirectives, ...regularProperties]

    // Если выбранное свойство существует - ничего не делаем
    if (selectedProperty && allKeys.includes(selectedProperty)) {
      return
    }

    // Если выбранное свойство было удалено - выбираем другое
    if (selectedProperty && !allKeys.includes(selectedProperty)) {
      setSelectedProperty(allKeys.length > 0 ? allKeys[0] : null)
    }
  }, [properties, selectedProperty, nodeLevelDirectives, regularProperties])

  const handleAddProperty = () => {
    if (!newPropertyKey || properties[newPropertyKey] !== undefined)
      return

    onChange({
      ...properties,
      [newPropertyKey]: '',
    })
    setSelectedProperty(newPropertyKey)
    setNewPropertyKey('')
  }

  const handleRemoveProperty = (key: string) => {
    const { [key]: _, ...rest } = properties
    onChange(rest)
    if (selectedProperty === key) {
      // При удалении выбираем другое свойство, чтобы избежать прыжка
      const remainingKeys = Object.keys(rest)
      setSelectedProperty(remainingKeys.length > 0 ? remainingKeys[0] : null)
    }
  }

  const handleUpdateProperty = (key: string, value: JsonValue) => {
    onChange({
      ...properties,
      [key]: value,
    })
  }

  const handleAddPreset = (presetType: DirectivePresetType) => {
    // Node-level директивы (@foreach, @if, @if_ctx) размещаются прямо в override узла
    if (presetType === 'foreach' || presetType === 'if' || presetType === 'if_ctx') {
      const directiveKey = presetType === 'foreach' ? '@foreach' : presetType === 'if' ? '@if' : '@if_ctx'
      const defaultValue = getDefaultPresetValue(presetType)
      onChange({
        ...properties,
        [directiveKey]: defaultValue,
      })
      setSelectedProperty(directiveKey)
      setShowPresetPicker(false)
      return
    }

    // Property-level директивы (reference, interpolation, map)
    // Если есть выбранное свойство - применяем пресет к нему
    if (selectedProperty && !isNodeLevelDirective(selectedProperty)) {
      const defaultValue = getDefaultPresetValue(presetType)
      onChange({
        ...properties,
        [selectedProperty]: defaultValue,
      })
      setShowPresetPicker(false)
      return
    }

    // Если нет выбранного свойства - предлагаем создать
    const propertyKey = prompt(
      'Введите имя свойства для override (например: text, url, label):',
    )

    if (!propertyKey) {
      setShowPresetPicker(false)
      return
    }

    const defaultValue = getDefaultPresetValue(presetType)
    onChange({
      ...properties,
      [propertyKey]: defaultValue,
    })
    setSelectedProperty(propertyKey)
    setShowPresetPicker(false)
  }

  return (
    <div className={styles.overrideEditor}>
      <div className={styles.overrideHeader}>
        <div className={styles.overrideTitle}>
          Node:
          {' '}
          {nodeId}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Input
            value={newPropertyKey}
            onChange={e => setNewPropertyKey(e.target.value)}
            placeholder="property_key"
            size={20}
          />
          <Button size="sm" onClick={handleAddProperty} disabled={!newPropertyKey}>
            <Plus size={14} />
          </Button>
        </div>
      </div>

      <div className={styles.presetSelector}>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setShowPresetPicker(!showPresetPicker)}
        >
          <Plus size={14} className="mr-2" />
          Добавить серверную логику
        </Button>

        {showPresetPicker && (
          <div style={{ marginTop: '8px' }}>
            <div className={styles.fieldHint} style={{ marginBottom: '8px' }}>
              💡
              {' '}
              <strong>Node-level:</strong>
              {' '}
              @foreach, @if, @if_ctx размещаются прямо в override узла.
              <br />
              <strong>Property-level:</strong>
              {' '}
              выберите свойство или создайте новое.
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              <Button size="sm" variant="secondary" onClick={() => handleAddPreset('foreach')}>
                @foreach (node-level)
              </Button>
              <Button size="sm" variant="secondary" onClick={() => handleAddPreset('if')}>
                @if (node-level)
              </Button>
              <Button size="sm" variant="secondary" onClick={() => handleAddPreset('if_ctx')}>
                @if_ctx (node-level)
              </Button>
              <div style={{ width: '100%', borderTop: '1px solid rgba(148, 163, 184, 0.2)', margin: '4px 0' }} />
              <Button size="sm" variant="secondary" onClick={() => handleAddPreset('reference')}>
                @ref (property)
              </Button>
              <Button size="sm" variant="secondary" onClick={() => handleAddPreset('interpolation')}>
                $$@var$$ (property)
              </Button>
              <Button size="sm" variant="secondary" onClick={() => handleAddPreset('map')}>
                Map (property)
              </Button>
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
        {/* Список директив и свойств */}
        <div style={{ width: '180px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {nodeLevelDirectives.length > 0 && (
            <div>
              <Label style={{ marginBottom: '4px', display: 'block', fontSize: '10px', color: 'rgba(15, 23, 42, 0.6)' }}>NODE DIRECTIVES</Label>
              {nodeLevelDirectives.map((key) => {
                const isSelected = selectedProperty === key
                return (
                  <div
                    key={key}
                    style={{
                      padding: '6px',
                      background: isSelected ? 'rgba(139, 92, 246, 0.1)' : 'rgba(243, 232, 255, 0.5)',
                      border: `1px solid ${isSelected ? 'rgba(139, 92, 246, 0.3)' : 'rgba(139, 92, 246, 0.2)'}`,
                      borderRadius: '4px',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                    onClick={() => setSelectedProperty(key)}
                  >
                    <span style={{ fontSize: '11px', fontFamily: 'monospace', fontWeight: 600 }}>{key}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleRemoveProperty(key)
                      }}
                      style={{ padding: '2px', height: 'auto' }}
                    >
                      <Trash2 size={12} />
                    </Button>
                  </div>
                )
              })}
            </div>
          )}

          <div>
            <Label style={{ marginBottom: '4px', display: 'block', fontSize: '10px', color: 'rgba(15, 23, 42, 0.6)' }}>PROPERTIES</Label>
            {regularProperties.length === 0 && (
              <p className={styles.fieldHint}>Нет свойств</p>
            )}
            {regularProperties.map((key) => {
              const isSelected = selectedProperty === key
              return (
                <div
                  key={key}
                  style={{
                    padding: '6px',
                    background: isSelected ? 'rgba(59, 130, 246, 0.1)' : 'rgba(248, 250, 252, 0.5)',
                    border: `1px solid ${isSelected ? 'rgba(59, 130, 246, 0.3)' : 'rgba(148, 163, 184, 0.2)'}`,
                    borderRadius: '4px',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '4px',
                  }}
                  onClick={() => setSelectedProperty(key)}
                >
                  <span style={{ fontSize: '11px', fontFamily: 'monospace' }}>{key}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleRemoveProperty(key)
                    }}
                    style={{ padding: '2px', height: 'auto' }}
                  >
                    <Trash2 size={12} />
                  </Button>
                </div>
              )
            })}
          </div>
        </div>

        {/* Редактор выбранного свойства */}
        <div style={{ flex: 1 }}>
          {selectedProperty && properties[selectedProperty] !== undefined && (
            <PropertyValueEditor
              key={selectedProperty}
              propertyKey={selectedProperty}
              value={properties[selectedProperty]}
              onChange={value => handleUpdateProperty(selectedProperty, value)}
              autocompleteContext={autocompleteContext}
            />
          )}
          {!selectedProperty && (
            <div style={{ padding: '24px', textAlign: 'center', color: 'rgba(15, 23, 42, 0.4)' }}>
              Выберите свойство для редактирования
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

interface PropertyValueEditorProps {
  propertyKey: string
  value: JsonValue
  onChange: (value: JsonValue) => void
  autocompleteContext: AutocompleteContext
}

/**
 * Редактор значения свойства с автоопределением типа и пресетами.
 */
function PropertyValueEditor({
  propertyKey,
  value,
  onChange,
  autocompleteContext,
}: PropertyValueEditorProps) {
  const valueType = detectValueType(value, propertyKey)
  const [editMode, setEditMode] = useState<'preset' | 'raw'>('preset')

  // Если значение - директива, показываем соответствующий пресет
  if (editMode === 'preset' && valueType !== 'raw') {
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <Label>
            {propertyKey}
            {' '}
            (
            {valueType}
            )
          </Label>
          <Button size="sm" variant="outline" onClick={() => setEditMode('raw')}>
            Показать JSON
          </Button>
        </div>
        {renderPresetEditor(valueType, value, onChange, autocompleteContext)}
      </div>
    )
  }

  // Raw JSON редактор
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <Label>{propertyKey}</Label>
        {valueType !== 'raw' && (
          <Button size="sm" variant="outline" onClick={() => setEditMode('preset')}>
            Показать пресет
          </Button>
        )}
      </div>
      <Textarea
        value={JSON.stringify(value, null, 2)}
        onChange={(e) => {
          try {
            onChange(JSON.parse(e.target.value))
          }
          catch {
            // Игнорируем невалидный JSON
          }
        }}
        rows={12}
        className={styles.jsonInput}
      />
    </div>
  )
}

/**
 * Определяет тип значения (raw или директива).
 */
function detectValueType(value: JsonValue, propertyKey: string): 'raw' | 'reference' | 'interpolation' | 'map' | 'if' | 'foreach' | 'if_ctx' {
  // Node-level директивы хранятся как массивы
  if (isNodeLevelDirective(propertyKey)) {
    if (propertyKey === '@foreach')
      return 'foreach'
    if (propertyKey === '@if' || propertyKey.startsWith('@if_'))
      return 'if'
    if (propertyKey === '@if_ctx')
      return 'if_ctx'
  }

  if (typeof value === 'string') {
    if (value.startsWith('@') && !value.includes(' '))
      return 'reference'
    if (value.includes('$$@') && value.includes('$$'))
      return 'interpolation'
  }

  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    if ('@foreach' in value)
      return 'foreach'
    if ('@if_ctx' in value)
      return 'if_ctx'
    if (Object.keys(value).some(k => k.startsWith('@if')))
      return 'if'
    if ('var' in value && 'map' in value)
      return 'map'
  }

  return 'raw'
}

/**
 * Рендерит редактор пресета в зависимости от типа.
 */
function renderPresetEditor(
  type: string,
  value: JsonValue,
  onChange: (value: JsonValue) => void,
  autocompleteContext: AutocompleteContext,
) {
  const presetConfig = convertValueToPresetConfig(type, value)

  if (!presetConfig) {
    return <div className={styles.fieldHint}>Не удалось распознать формат директивы</div>
  }

  const handlePresetChange = (config: PresetConfig) => {
    const newValue = convertPresetConfigToValue(config)
    onChange(newValue)
  }

  switch (type) {
    case 'reference':
      return (
        <ReferencePreset
          config={presetConfig as any}
          onChange={handlePresetChange}
          autocompleteContext={autocompleteContext}
        />
      )
    case 'interpolation':
      return (
        <InterpolationPreset
          config={presetConfig as any}
          onChange={handlePresetChange}
          autocompleteContext={autocompleteContext}
        />
      )
    case 'map':
      return (
        <MapPreset
          config={presetConfig as any}
          onChange={handlePresetChange}
          autocompleteContext={autocompleteContext}
        />
      )
    case 'if':
      return (
        <IfPreset
          config={presetConfig as any}
          onChange={handlePresetChange}
          autocompleteContext={autocompleteContext}
        />
      )
    case 'foreach':
      return (
        <ForeachPreset
          config={presetConfig as any}
          onChange={handlePresetChange}
          autocompleteContext={autocompleteContext}
        />
      )
    case 'if_ctx':
      return (
        <IfCtxPreset
          config={presetConfig as any}
          onChange={handlePresetChange}
          autocompleteContext={autocompleteContext}
        />
      )
    default:
      return null
  }
}

/**
 * Конвертирует JSON значение в PresetConfig.
 */
function convertValueToPresetConfig(type: string, value: JsonValue): PresetConfig | null {
  try {
    switch (type) {
      case 'reference':
        return {
          type: 'reference',
          key: typeof value === 'string' ? value.replace('@', '') : '',
        }
      case 'interpolation': {
        const str = typeof value === 'string' ? value : ''
        const match = str.match(/^(.*?)\$\$@(\w+)\$\$(.*)$/)
        return {
          type: 'interpolation',
          key: match?.[2] || '',
          prefix: match?.[1] || undefined,
          suffix: match?.[3] || undefined,
        }
      }
      case 'map':
        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          const obj = value as Record<string, any>
          return {
            type: 'map',
            varKey: obj.var || '',
            map: obj.map || {},
            defaultValue: obj.default,
          }
        }
        return null
      case 'if':
        // Node-level: прямой массив [condition, thenPatch, elsePatch?]
        if (Array.isArray(value)) {
          const [condition, thenPatch, elsePatch] = value
          return {
            type: 'if',
            name: '@if',
            condition: typeof condition === 'string' ? condition.replace('!', '') : '',
            not: typeof condition === 'string' && condition.startsWith('!'),
            thenPatch: thenPatch || {},
            elsePatch: elsePatch || undefined,
          }
        }
        return null
      case 'foreach':
        // Node-level: прямой массив [sourceKey, targetField, itemTemplate]
        if (Array.isArray(value)) {
          const [sourceKey, targetField, itemTemplate] = value
          return {
            type: 'foreach',
            sourceKey: sourceKey?.toString() || '',
            targetField: targetField?.toString() || 'items',
            itemTemplate: {
              baseType: 'custom',
              fields: Object.entries(itemTemplate || {}).reduce((acc, [k, v]) => {
                acc[k] = { mode: 'literal', value: v }
                return acc
              }, {} as any),
            },
          }
        }
        return null
      case 'if_ctx':
        // Node-level: прямой массив [sourceKey, thenPatch, elsePatch?]
        if (Array.isArray(value)) {
          const [sourceKey, thenPatch, elsePatch] = value
          return {
            type: 'if_ctx',
            sourceKey: sourceKey?.toString() || '',
            thenPatch: thenPatch || {},
            elsePatch: elsePatch?.toString() || undefined,
          }
        }
        return null
      default:
        return null
    }
  }
  catch {
    return null
  }
}

/**
 * Конвертирует PresetConfig обратно в JSON значение.
 */
function convertPresetConfigToValue(config: PresetConfig): JsonValue {
  switch (config.type) {
    case 'reference':
      return `@${config.key}`
    case 'interpolation':
      return `${config.prefix || ''}$$@${config.key}$$${config.suffix || ''}`
    case 'map':
      return {
        var: config.varKey,
        map: config.map,
        ...(config.defaultValue !== undefined ? { default: config.defaultValue } : {}),
      }
    case 'if':
      // Node-level: возвращаем прямой массив
      return [
        config.not ? `!${config.condition}` : config.condition,
        config.thenPatch,
        ...(config.elsePatch ? [config.elsePatch] : []),
      ]
    case 'foreach': {
      // Node-level: возвращаем прямой массив
      const itemTemplateObj: Record<string, any> = {}
      Object.entries(config.itemTemplate.fields).forEach(([key, fieldConfig]) => {
        itemTemplateObj[key] = fieldConfig.value
      })
      return [config.sourceKey, config.targetField, itemTemplateObj]
    }
    case 'if_ctx':
      // Node-level: возвращаем прямой массив
      return [
        config.sourceKey,
        config.thenPatch,
        ...(config.elsePatch ? [config.elsePatch] : []),
      ]
  }
}

/**
 * Возвращает значение по умолчанию для пресета.
 */
function getDefaultPresetValue(presetType: DirectivePresetType): JsonValue {
  switch (presetType) {
    case 'reference':
      return '@key'
    case 'interpolation':
      return '$$@key$$'
    case 'map':
      return { var: 'key', map: {}, default: '' }
    case 'if':
      return ['condition', {}]
    case 'foreach':
      return ['array', 'items', {}]
    case 'if_ctx':
      return ['key', {}]
  }
}
