import type { Var } from '@ok/bdui-renderer'
import { CircleQuestionMarkIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip.tsx'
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
          <div className="flex justify-between items-center gap-3">
            <div className="flex items-center gap-1">
              <CardTitle>Переменные</CardTitle>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon-sm">
                    <CircleQuestionMarkIcon className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>
                    Управление клиентскими переменными для использования в шаблонах.
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon-sm" onClick={handleAddClick}>
                  <PlusIcon className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Добавить</p>
              </TooltipContent>
            </Tooltip>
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
