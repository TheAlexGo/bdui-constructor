/* eslint-disable no-alert */
import type { Var } from '@ok/bdui-renderer'
import type { JsonValue } from '@/bdui/prerender'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { VariableList } from '@/widgets/builder/ui/VariableList.tsx'
import styles from './Builder.module.css'

interface ServerVarsPanelProps {
  /**
   * Текущие server variables.
   */
  serverVars: Record<string, JsonValue>
  /**
   * Обработчик изменения server variables.
   */
  onUpdate: (vars: Record<string, JsonValue>) => void
}

type VarType = 'string' | 'number' | 'boolean' | 'null' | 'object' | 'array'

/**
 * Панель для редактирования Server Variables (Preview).
 */
export function ServerVarsPanel({ serverVars, onUpdate }: ServerVarsPanelProps) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)

  const handleAdd = () => {
    setIsAddDialogOpen(true)
  }

  const handleDelete = (key: string) => {
    const next = { ...serverVars }
    delete next[key]
    onUpdate(next)
  }

  const handleSave = (variable: Var) => {
    onUpdate({
      ...serverVars,
      [variable.name]: variable.value as JsonValue,
    })
  }

  const handleReset = () => {
    if (window.confirm('Сбросить все server variables?')) {
      onUpdate({})
    }
  }

  const handleExport = () => {
    const json = JSON.stringify(serverVars, null, 2)
    navigator.clipboard.writeText(json)
      .then(() => alert('Server variables скопированы в буфер обмена'))
      .catch(() => alert('Ошибка копирования'))
  }

  const handleImport = () => {
    const json = prompt('Вставьте JSON с server variables:')
    if (!json) {
      return
    }

    try {
      const parsed = JSON.parse(json)
      if (typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new TypeError('Ожидается объект')
      }
      onUpdate(parsed)
    }
    catch (err) {
      alert(`Ошибка импорта: ${String(err)}`)
    }
  }

  return (
    <Card className={`${styles.panel} ${styles.panelFill}`}>
      <CardHeader>
        <CardTitle>Server Variables (Preview)</CardTitle>
        <CardDescription>
          Переменные для prerender в preview режиме.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3 min-h-0">
        <div className={styles.varActions}>
          <Button onClick={handleAdd} size="sm">
            Добавить
          </Button>
          <Button onClick={handleExport} size="sm" variant="outline">
            Экспорт
          </Button>
          <Button onClick={handleImport} size="sm" variant="outline">
            Импорт
          </Button>
          <Button onClick={handleReset} size="sm" variant="destructive">
            Сброс
          </Button>
        </div>

        <VariableList
          variables={serverVarsToVarConverter(serverVars)}
          isAddDialogOpen={isAddDialogOpen}
          setIsAddDialogOpen={setIsAddDialogOpen}
          onAdd={handleSave}
          onUpdate={handleSave}
          onRemove={handleDelete}
        />
      </CardContent>
    </Card>
  )
}

function detectType(_v: JsonValue): VarType {
  const value = JSON.parse(JSON.stringify(_v))
  if (value === null) {
    return 'null'
  }
  if (Array.isArray(value)) {
    return 'array'
  }
  if (typeof value === 'boolean') {
    return 'boolean'
  }
  if (typeof value === 'number') {
    return 'number'
  }
  if (typeof value === 'string') {
    return 'string'
  }
  return 'object'
}

function serverVarsToVarConverter(serverVars: Record<string, JsonValue>): Record<string, Var> {
  return Object.entries(serverVars).reduce<Record<string, Var>>((acc, [name, value]) => {
    acc[name] = {
      name,
      type: detectType(value),
      value,
    }
    return acc
  }, {} as Record<string, Var>)
}
