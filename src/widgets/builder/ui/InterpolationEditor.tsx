import type { Var } from '@ok/bdui-renderer'
import type { ChangeEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { insertVarMarker } from '../lib/varUtils'
import styles from './Builder.module.css'

interface InterpolationEditorProps {
  /**
   * Текущее значение строки с плейсхолдерами.
   */
  value: string
  /**
   * Коллбек изменения значения.
   */
  onChange: (value: string) => void
  /**
   * Доступные переменные.
   */
  variables: Record<string, Var>
  /**
   * ID для контрола.
   */
  id?: string
  /**
   * Плейсхолдер для поля ввода.
   */
  placeholder?: string
}

/**
 * Редактор для строковой интерполяции с переменными (синтаксис $$varName$$).
 */
export function InterpolationEditor({
  value,
  onChange,
  variables,
  id,
  placeholder = 'Введите текст с $$переменными$$',
}: InterpolationEditorProps) {
  const variableNames = Object.keys(variables)

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value)
  }

  const handleInsertVar = (varName: string) => {
    const newValue = insertVarMarker(value, varName)
    onChange(newValue)
  }

  return (
    <div className={styles.interpolationEditor}>
      <Input
        id={id}
        value={value}
        onChange={handleInputChange}
        placeholder={placeholder}
        className="w-full"
      />
      {variableNames.length > 0 && (
        <div className={styles.varButtons}>
          <div className={styles.varButtonsLabel}>Вставить переменную:</div>
          <div className={styles.varButtonsList}>
            {variableNames.map(varName => (
              <TooltipProvider key={varName}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleInsertVar(varName)}
                      className={styles.varButton}
                    >
                      {varName}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>
                      Тип:
                      {' '}
                      {variables[varName]?.type ?? 'unknown'}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
