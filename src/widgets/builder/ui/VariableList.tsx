import type { Var } from '@ok/bdui-renderer'
import type { Dispatch, SetStateAction } from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button.tsx'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog.tsx'
import { ScrollArea } from '@/components/ui/scroll-area.tsx'
import styles from './Builder.module.css'
import { VariableCard } from './VariableCard.tsx'
import { VariableEditor } from './VariableEditor.tsx'

const VARIABLE_DEFAULT = {
  name: '',
  type: 'string',
  value: '',
}

interface VariableListProps {
  variables: Record<string, Var>
  isAddDialogOpen: boolean
  setIsAddDialogOpen: Dispatch<SetStateAction<this['isAddDialogOpen']>>
  onAdd: (variable: Var) => void
  onUpdate: (variable: Var) => void
  onRemove: (name: string) => void
}

export function VariableList({ variables, isAddDialogOpen, setIsAddDialogOpen, onAdd, onUpdate, onRemove }: VariableListProps) {
  const [newVariable, setNewVariable] = useState<Var>(VARIABLE_DEFAULT)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingVariable, setEditingVariable] = useState<Var | null>(null)
  const variableEntries = Object.entries(variables)

  const handleAddConfirm = () => {
    if (newVariable.name.trim() === '') {
      return
    }

    if (variables[newVariable.name]) {
      return
    }

    onAdd(newVariable)
    setIsAddDialogOpen(false)
    setNewVariable(VARIABLE_DEFAULT)
  }

  const handleEditClick = (varName: string) => {
    const variable = variables[varName]
    if (!variable) {
      return
    }
    setEditingVariable({ ...variable })
    setIsEditDialogOpen(true)
  }

  const handleEditConfirm = () => {
    if (!editingVariable) {
      return
    }

    onUpdate(editingVariable)
    setIsEditDialogOpen(false)
    setEditingVariable(null)
  }

  const handleRemoveClick = (varName: string) => {
    // eslint-disable-next-line no-alert
    if (confirm(`Удалить переменную "${varName}"?`)) {
      onRemove(varName)
    }
  }
  return (
    <>
      <ScrollArea className="flex-1 min-h-0">
        {variableEntries.length === 0
          ? (
              <div className={styles.inspectorHint}>
                Нет переменных. Нажмите «Добавить», чтобы создать первую переменную.
              </div>
            )
          : (
              <div className="flex flex-col gap-2">
                {variableEntries.map(([name, variable]) => (
                  <VariableCard
                    key={name}
                    variable={variable}
                    handleEditClick={handleEditClick}
                    handleRemoveClick={handleRemoveClick}
                  />
                ))}
              </div>
            )}
      </ScrollArea>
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
