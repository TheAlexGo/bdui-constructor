import type { Var } from '@ok/bdui-renderer'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { VariableList } from '@/widgets/builder/ui/VariableList.tsx'
import styles from './Builder.module.css'

interface VariablesPanelProps {
  /**
   * Объект переменных.
   */
  variables: Record<string, Var>
  /**
   * Коллбек добавления переменной.
   */
  onAdd: (variable: Var) => void
  /**
   * Коллбек обновления переменной.
   */
  onUpdate: (oldName: string, variable: Var) => void
  /**
   * Коллбек удаления переменной.
   */
  onRemove: (name: string) => void
}

/**
 * Панель управления переменными с возможностью создания, редактирования и удаления.
 */
export function VariablesPanel({ variables, onAdd, onUpdate, onRemove }: VariablesPanelProps) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)

  const handleAddClick = () => {
    setIsAddDialogOpen(true)
  }

  const handleAdd = (variable: Var) => {
    onAdd(variable)
  }
  const handleUpdate = (variable: Var) => {
    onUpdate(variable.name, variable)
  }
  const handleRemove = (name: string) => {
    onRemove(name)
  }

  return (
    <>
      <Card className={`${styles.panel} ${styles.panelFill}`}>
        <CardHeader>
          <div className={styles.panelHeaderRow}>
            <div>
              <CardTitle>Переменные</CardTitle>
              <CardDescription>Управление клиентскими переменными для использования в шаблонах.</CardDescription>
            </div>
            <Button size="sm" onClick={handleAddClick}>
              <Plus className="size-4 mr-1" />
              Добавить
            </Button>
          </div>
        </CardHeader>
        <CardContent className={`${styles.panelContent} ${styles.panelContentFill}`}>
          <VariableList
            variables={variables}
            isAddDialogOpen={isAddDialogOpen}
            setIsAddDialogOpen={setIsAddDialogOpen}
            onAdd={handleAdd}
            onUpdate={handleUpdate}
            onRemove={handleRemove}
          />
        </CardContent>
      </Card>

    </>
  )
}
