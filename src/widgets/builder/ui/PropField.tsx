import type { ChangeEvent } from 'react'

import type { BuilderPropSchema } from '@/entities/builder'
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
import styles from './Builder.module.css'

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
}

/**
 * Универсальное поле редактирования для инспектора.
 */
export function PropField({ schema, value, onChange }: PropFieldProps) {
  const fieldId = `prop-${schema.key}`
  const descriptionId = `${fieldId}-description`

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

  return (
    <div className={styles.field}>
      <div className={styles.fieldHeader}>
        <Label className={styles.fieldLabel} htmlFor={fieldId}>{schema.label}</Label>
        <p id={descriptionId} className={styles.fieldDescription}>{schema.description}</p>
      </div>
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
      </div>
    </div>
  )
}
