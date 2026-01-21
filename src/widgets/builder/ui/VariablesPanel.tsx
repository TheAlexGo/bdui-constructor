import type { Var } from '@ok/bdui-renderer'

import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import styles from './Builder.module.css'
import { VariableEditor } from './VariableEditor'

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
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingVarName, setEditingVarName] = useState<string | null>(null)
  const [newVariable, setNewVariable] = useState<Var>({
    name: '',
    type: 'string',
    value: '',
  })
  const [editingVariable, setEditingVariable] = useState<Var | null>(null)

  const variableEntries = Object.entries(variables)

  const handleAddClick = () => {
    setNewVariable({
      name: '',
      type: 'string',
      value: '',
    })
    setIsAddDialogOpen(true)
  }

  const handleAddConfirm = () => {
    if (newVariable.name.trim() === '') {
      return
    }

    if (variables[newVariable.name]) {
      return
    }

    onAdd(newVariable)
    setIsAddDialogOpen(false)
  }

  const handleEditClick = (varName: string) => {
    const variable = variables[varName]
    if (!variable) {
      return
    }
    setEditingVarName(varName)
    setEditingVariable({ ...variable })
    setIsEditDialogOpen(true)
  }

  const handleEditConfirm = () => {
    if (!editingVarName || !editingVariable) {
      return
    }

    onUpdate(editingVarName, editingVariable)
    setIsEditDialogOpen(false)
    setEditingVarName(null)
    setEditingVariable(null)
  }

  const handleRemoveClick = (varName: string) => {
    // eslint-disable-next-line no-alert
    if (confirm(`Удалить переменную "${varName}"?`)) {
      onRemove(varName)
    }
  }

  const formatValue = (value: unknown): string => {
    if (value === null || value === undefined) {
      return 'null'
    }

    if (typeof value === 'string') {
      return `"${value}"`
    }

    if (typeof value === 'object') {
      return JSON.stringify(value)
    }

    return String(value)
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
          <ScrollArea className={styles.panelScroll}>
            {variableEntries.length === 0
              ? (
                  <div className={styles.inspectorHint}>
                    Нет переменных. Нажмите «Добавить», чтобы создать первую переменную.
                  </div>
                )
              : (
                  <div className={styles.variablesList}>
                    {variableEntries.map(([name, variable]) => (
                      <div key={name} className={styles.variableItem}>
                        <div className={styles.variableInfo}>
                          <div className={styles.variableName}>{name}</div>
                          <div className={styles.variableMeta}>
                            {variable.type}
                            {' '}
                            =
                            {' '}
                            <span className={styles.variableValue}>
                              {formatValue(variable.value)}
                            </span>
                          </div>
                        </div>
                        <div className={styles.variableActions}>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleEditClick(name)}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleRemoveClick(name)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Добавить переменную</DialogTitle>
            <DialogDescription>
              Создайте новую переменную для использования в шаблонах.
            </DialogDescription>
          </DialogHeader>
          <VariableEditor
            variable={newVariable}
            onChange={setNewVariable}
            isNew
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Отмена
            </Button>
            <Button
              onClick={handleAddConfirm}
              disabled={newVariable.name.trim() === '' || !!variables[newVariable.name]}
            >
              Добавить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Редактировать переменную</DialogTitle>
            <DialogDescription>
              Измените значение и тип переменной.
            </DialogDescription>
          </DialogHeader>
          {editingVariable && (
            <VariableEditor
              variable={editingVariable}
              onChange={setEditingVariable}
              isNew={false}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Отмена
            </Button>
            <Button onClick={handleEditConfirm}>
              Сохранить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
