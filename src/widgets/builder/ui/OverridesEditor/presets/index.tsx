import type { AutocompleteContext, IfCtxPresetConfig, IfPresetConfig, InterpolationPresetConfig, MapPresetConfig, PresetConfig, ReferencePresetConfig } from '../serverTypes'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { KeyAutocomplete } from '../KeyAutocomplete'
import styles from '../OverridesEditor.module.css'

export { ForeachPreset } from './ForeachPreset'

interface BasePresetProps<T extends PresetConfig> {
  config: T
  onChange: (config: T) => void
  autocompleteContext: AutocompleteContext
}

/**
 * Пресет для Reference (@ref).
 */
export function ReferencePreset({
  config,
  onChange,
  autocompleteContext,
}: BasePresetProps<ReferencePresetConfig>) {
  return (
    <div className={styles.presetContainer}>
      <div className={styles.presetSection}>
        <Label>Variable Key</Label>
        <KeyAutocomplete
          value={config.key}
          onChange={key => onChange({ ...config, key })}
          context={autocompleteContext}
          placeholder="Выберите переменную"
        />
        <p className={styles.fieldHint}>
          Ключ переменной из ctx/serverData/serverVars
        </p>
      </div>

      <div className={styles.presetSection}>
        <Label>JSON Preview (Read-only)</Label>
        <Input
          value={`"@${config.key}"`}
          readOnly
          className={styles.jsonPreview}
        />
      </div>
    </div>
  )
}

/**
 * Пресет для Interpolation ($$@var$$).
 */
export function InterpolationPreset({
  config,
  onChange,
  autocompleteContext,
}: BasePresetProps<InterpolationPresetConfig>) {
  return (
    <div className={styles.presetContainer}>
      <div className={styles.presetSection}>
        <Label>Variable Key</Label>
        <KeyAutocomplete
          value={config.key}
          onChange={key => onChange({ ...config, key })}
          context={autocompleteContext}
          placeholder="Выберите переменную"
        />
        <p className={styles.fieldHint}>
          Ключ переменной для интерполяции
        </p>
      </div>

      <div className={styles.presetSection}>
        <Label>Prefix (optional)</Label>
        <Input
          value={config.prefix || ''}
          onChange={e => onChange({ ...config, prefix: e.target.value })}
          placeholder="Текст перед значением"
        />
      </div>

      <div className={styles.presetSection}>
        <Label>Suffix (optional)</Label>
        <Input
          value={config.suffix || ''}
          onChange={e => onChange({ ...config, suffix: e.target.value })}
          placeholder="Текст после значения"
        />
      </div>

      <div className={styles.presetSection}>
        <Label>JSON Preview (Read-only)</Label>
        <Input
          value={`"${config.prefix || ''}$$@${config.key}$$${config.suffix || ''}"`}
          readOnly
          className={styles.jsonPreview}
        />
      </div>
    </div>
  )
}

/**
 * Пресет для Map ({var, map, default}).
 */
export function MapPreset({
  config,
  onChange,
  autocompleteContext,
}: BasePresetProps<MapPresetConfig>) {
  const [newCaseKey, setNewCaseKey] = useState('')
  const [newCaseValue, setNewCaseValue] = useState('')

  const handleAddCase = () => {
    if (!newCaseKey)
      return

    onChange({
      ...config,
      map: {
        ...config.map,
        [newCaseKey]: newCaseValue,
      },
    })
    setNewCaseKey('')
    setNewCaseValue('')
  }

  const handleRemoveCase = (key: string) => {
    const { [key]: _, ...rest } = config.map
    onChange({ ...config, map: rest })
  }

  return (
    <div className={styles.presetContainer}>
      <div className={styles.presetSection}>
        <Label>Variable Key</Label>
        <KeyAutocomplete
          value={config.varKey}
          onChange={varKey => onChange({ ...config, varKey })}
          context={autocompleteContext}
          placeholder="Выберите переменную"
        />
        <p className={styles.fieldHint}>
          Переменная для маппинга
        </p>
      </div>

      <div className={styles.presetSection}>
        <Label>Map Cases</Label>
        <div className={styles.mapCases}>
          {Object.entries(config.map).map(([key, value]) => (
            <div key={key} className={styles.mapCase}>
              <span className={styles.caseKey}>{key}</span>
              <span className={styles.caseArrow}>→</span>
              <span className={styles.caseValue}>
                {typeof value === 'string' ? value : JSON.stringify(value)}
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleRemoveCase(key)}
              >
                <Trash2 size={14} />
              </Button>
            </div>
          ))}
        </div>

        <div className={styles.addCaseForm}>
          <Input
            value={newCaseKey}
            onChange={e => setNewCaseKey(e.target.value)}
            placeholder="Ключ"
            className={styles.addCaseInput}
          />
          <Input
            value={newCaseValue}
            onChange={e => setNewCaseValue(e.target.value)}
            placeholder="Значение"
            className={styles.addCaseInput}
          />
          <Button size="sm" onClick={handleAddCase}>
            <Plus size={14} />
          </Button>
        </div>
      </div>

      <div className={styles.presetSection}>
        <Label>Default Value</Label>
        <Input
          value={typeof config.defaultValue === 'string' ? config.defaultValue : JSON.stringify(config.defaultValue)}
          onChange={e => onChange({ ...config, defaultValue: e.target.value })}
          placeholder="Значение по умолчанию"
        />
      </div>

      <div className={styles.presetSection}>
        <Label>JSON Preview (Read-only)</Label>
        <Textarea
          value={JSON.stringify({
            var: config.varKey,
            map: config.map,
            default: config.defaultValue,
          }, null, 2)}
          readOnly
          rows={6}
          className={styles.jsonPreview}
        />
      </div>
    </div>
  )
}

/**
 * Пресет для If (@if или @if_customName).
 */
export function IfPreset({
  config,
  onChange,
  autocompleteContext,
}: BasePresetProps<IfPresetConfig>) {
  return (
    <div className={styles.presetContainer}>
      <div className={styles.presetSection}>
        <Label>Directive Name</Label>
        <Input
          value={config.name}
          onChange={e => onChange({ ...config, name: e.target.value })}
          placeholder="@if"
        />
        <p className={styles.fieldHint}>
          Имя директивы (например, @if или @if_customName)
        </p>
      </div>

      <div className={styles.presetSection}>
        <Label>Condition</Label>
        <KeyAutocomplete
          value={config.condition}
          onChange={condition => onChange({ ...config, condition })}
          context={{
            ctxKeys: [],
            serverDataKeys: autocompleteContext.serverDataKeys,
            serverVarsKeys: autocompleteContext.serverVarsKeys,
          }}
          placeholder="Выберите условие"
        />
      </div>

      <div className={styles.presetSection}>
        <div className={styles.switchRow}>
          <Label>NOT (инверсия)</Label>
          <Switch
            checked={config.not}
            onCheckedChange={not => onChange({ ...config, not })}
          />
        </div>
        <p className={styles.fieldHint}>
          Инвертировать условие (!condition)
        </p>
      </div>

      <div className={styles.presetSection}>
        <Label>Then Patch</Label>
        <Textarea
          value={JSON.stringify(config.thenPatch, null, 2)}
          onChange={(e) => {
            try {
              onChange({ ...config, thenPatch: JSON.parse(e.target.value) })
            }
            catch {
              // Игнорируем невалидный JSON
            }
          }}
          rows={5}
          className={styles.jsonInput}
        />
      </div>

      <div className={styles.presetSection}>
        <Label>Else Patch (optional)</Label>
        <Textarea
          value={JSON.stringify(config.elsePatch || {}, null, 2)}
          onChange={(e) => {
            try {
              onChange({ ...config, elsePatch: JSON.parse(e.target.value) })
            }
            catch {
              // Игнорируем невалидный JSON
            }
          }}
          rows={5}
          className={styles.jsonInput}
        />
      </div>

      <div className={styles.presetSection}>
        <Label>JSON Preview (Read-only)</Label>
        <Textarea
          value={JSON.stringify({
            [config.name]: [
              config.not ? `!${config.condition}` : config.condition,
              config.thenPatch,
              ...(config.elsePatch ? [config.elsePatch] : []),
            ],
          }, null, 2)}
          readOnly
          rows={8}
          className={styles.jsonPreview}
        />
      </div>
    </div>
  )
}

/**
 * Пресет для IfCtx (@if_ctx).
 */
export function IfCtxPreset({
  config,
  onChange,
  autocompleteContext,
}: BasePresetProps<IfCtxPresetConfig>) {
  return (
    <div className={styles.presetContainer}>
      <div className={styles.presetSection}>
        <Label>Source Key (from ctx)</Label>
        <KeyAutocomplete
          value={config.sourceKey}
          onChange={sourceKey => onChange({ ...config, sourceKey })}
          context={{
            ctxKeys: autocompleteContext.ctxKeys,
            serverDataKeys: [],
            serverVarsKeys: [],
          }}
          placeholder="Выберите ключ из ctx"
        />
        <p className={styles.fieldHint}>
          Ключ из объекта ctx для проверки
        </p>
      </div>

      <div className={styles.presetSection}>
        <Label>Then Patch (with ctx refs)</Label>
        <Textarea
          value={JSON.stringify(config.thenPatch, null, 2)}
          onChange={(e) => {
            try {
              onChange({ ...config, thenPatch: JSON.parse(e.target.value) })
            }
            catch {
              // Игнорируем невалидный JSON
            }
          }}
          rows={5}
          className={styles.jsonInput}
        />
        <p className={styles.fieldHint}>
          Патч с ссылками на ctx (например, @field, @ratio)
        </p>
      </div>

      <div className={styles.presetSection}>
        <Label>Else Patch (optional)</Label>
        <Textarea
          value={JSON.stringify(config.elsePatch || {}, null, 2)}
          onChange={(e) => {
            try {
              onChange({ ...config, elsePatch: JSON.parse(e.target.value) })
            }
            catch {
              // Игнорируем невалидный JSON
            }
          }}
          rows={5}
          className={styles.jsonInput}
        />
      </div>

      <div className={styles.presetSection}>
        <Label>JSON Preview (Read-only)</Label>
        <Textarea
          value={JSON.stringify({
            '@if_ctx': [
              config.sourceKey,
              config.thenPatch,
              ...(config.elsePatch ? [config.elsePatch] : []),
            ],
          }, null, 2)}
          readOnly
          rows={8}
          className={styles.jsonPreview}
        />
      </div>
    </div>
  )
}
