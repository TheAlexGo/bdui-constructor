import type { Var } from '@ok/bdui-renderer'
import type { ChangeEvent } from 'react'

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import styles from './Builder.module.css'

interface VariableEditorProps {
  /**
   * Редактируемая переменная.
   */
  variable: Var
  /**
   * Коллбек изменения переменной.
   */
  onChange: (variable: Var) => void
  /**
   * Признак новой переменной (имя можно менять).
   */
  isNew?: boolean
}

/**
 * Редактор переменной с полями name, type, value.
 */
export function VariableEditor({ variable, onChange, isNew = false }: VariableEditorProps) {
  const [jsonError, setJsonError] = useState('')

  const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange({
      ...variable,
      name: event.target.value,
    })
  }

  const handleTypeChange = (nextType: string) => {
    // При смене типа сбрасываем значение на дефолтное для нового типа
    let nextValue: unknown

    switch (nextType) {
      case 'string':
        nextValue = ''
        break
      case 'number':
        nextValue = 0
        break
      case 'boolean':
        nextValue = false
        break
      case 'object':
      case 'array':
        nextValue = null
        break
    }

    onChange({
      ...variable,
      type: nextType,
      value: nextValue,
    })
  }

  const handleStringChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange({
      ...variable,
      value: event.target.value,
    })
  }

  const handleNumberChange = (event: ChangeEvent<HTMLInputElement>) => {
    const rawValue = event.target.value
    if (rawValue === '') {
      onChange({
        ...variable,
        value: 0,
      })
      return
    }

    const parsed = Number(rawValue)
    onChange({
      ...variable,
      value: Number.isFinite(parsed) ? parsed : 0,
    })
  }

  const handleBooleanChange = (nextValue: string) => {
    onChange({
      ...variable,
      value: nextValue === 'true',
    })
  }

  const handleJsonChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const rawValue = event.target.value
    setJsonError('')

    if (rawValue.trim() === '') {
      onChange({
        ...variable,
        value: null,
      })
      return
    }

    try {
      const parsed = JSON.parse(rawValue)
      onChange({
        ...variable,
        value: parsed,
      })
    }
    catch {
      setJsonError('Неверный формат JSON')
    }
  }

  const renderValueEditor = () => {
    switch (variable.type) {
      case 'string':
        return (
          <Input
            value={typeof variable.value === 'string' ? variable.value : ''}
            onChange={handleStringChange}
            placeholder="Введите строку"
          />
        )

      case 'number':
        return (
          <Input
            type="number"
            value={typeof variable.value === 'number' ? variable.value : 0}
            onChange={handleNumberChange}
          />
        )

      case 'boolean':
        return (
          <Select
            value={String(variable.value)}
            onValueChange={handleBooleanChange}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="true">true</SelectItem>
              <SelectItem value="false">false</SelectItem>
            </SelectContent>
          </Select>
        )

      case 'object':
      case 'array':
        return (
          <div className={styles.field}>
            <Textarea
              value={variable.value != null ? JSON.stringify(variable.value, null, 2) : ''}
              onChange={handleJsonChange}
              placeholder="Введите JSON"
              className={styles.fieldJson}
            />
            {jsonError && (
              <p className={styles.errorText}>{jsonError}</p>
            )}
          </div>
        )

      default:
        return (
          <Input
            value={String(variable.value ?? '')}
            onChange={handleStringChange}
            placeholder="Введите значение"
          />
        )
    }
  }

  return (
    <div className={styles.variableEditor}>
      <div className={styles.field}>
        <Label htmlFor="var-name">Имя переменной</Label>
        <Input
          id="var-name"
          value={variable.name}
          onChange={handleNameChange}
          placeholder="varName"
          disabled={!isNew}
        />
      </div>

      <div className={styles.field}>
        <Label htmlFor="var-type">Тип</Label>
        <Select value={variable.type} onValueChange={handleTypeChange}>
          <SelectTrigger id="var-type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="string">string</SelectItem>
            <SelectItem value="number">number</SelectItem>
            <SelectItem value="boolean">boolean</SelectItem>
            <SelectItem value="object">object</SelectItem>
            <SelectItem value="array">array</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className={styles.field}>
        <Label htmlFor="var-value">Значение</Label>
        {renderValueEditor()}
      </div>
    </div>
  )
}
