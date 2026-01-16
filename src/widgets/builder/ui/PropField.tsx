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
        <Label className={styles.fieldLabel}>{schema.label}</Label>
        <p className={styles.fieldDescription}>{schema.description}</p>
      </div>
      <div className={styles.fieldControl}>
        {schema.control === 'text' && (
          <Input
            value={typeof value === 'string' ? value : ''}
            placeholder={schema.placeholder}
            onChange={handleTextChange}
          />
        )}
        {schema.control === 'textarea' && (
          <Textarea
            value={typeof value === 'string' ? value : ''}
            placeholder={schema.placeholder}
            onChange={handleTextChange}
          />
        )}
        {schema.control === 'number' && (
          <Input
            type="number"
            value={typeof value === 'number' ? value : ''}
            min={schema.min}
            max={schema.max}
            step={schema.step}
            onChange={handleNumberChange}
          />
        )}
        {schema.control === 'boolean' && (
          <div className={styles.switchRow}>
            <Switch
              checked={Boolean(value)}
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
              <SelectTrigger disabled={isDisabled}>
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
