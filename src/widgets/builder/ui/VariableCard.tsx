import type { Var } from '@ok/bdui-renderer'
import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button.tsx'
import { formatValue } from '@/widgets/builder/lib/varUtils.ts'
import styles from '@/widgets/builder/ui/Builder.module.css'

interface VariableCardProps {
  variable: Var
  handleEditClick?: (varName: string) => void
  handleRemoveClick?: (varName: string) => void
}

export function VariableCard({
  variable,
  handleEditClick,
  handleRemoveClick,
}: VariableCardProps) {
  return (
    <div className={styles.variableItem}>
      <div className={styles.variableInfo}>
        <div className={styles.variableName}>{variable.name}</div>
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
        {handleEditClick && (
          <Button
            size="icon"
            variant="ghost"
            onClick={() => handleEditClick(variable.name)}
          >
            <Pencil className="size-4" />
          </Button>
        )}
        {handleRemoveClick && (
          <Button
            size="icon"
            variant="ghost"
            onClick={() => handleRemoveClick(variable.name)}
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
