import type { FieldByVar, Var, VarRule } from '@ok/bdui-renderer'
import type { BuilderPropSchema } from '@/entities/builder'

import { ChevronDown, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import styles from './Builder.module.css'
import { VarRuleEditor } from './VarRuleEditor'

interface FieldByVarEditorProps<T> {
  /**
   * Массив правил.
   */
  value: FieldByVar<T>
  /**
   * Коллбек изменения массива правил.
   */
  onChange: (value: FieldByVar<T>) => void
  /**
   * Доступные переменные.
   */
  variables: Record<string, Var>
  /**
   * Схема свойства для рендера редактора значений.
   */
  schema: BuilderPropSchema
  /**
   * ID для контрола.
   */
  id?: string
}

/**
 * Редактор для массива правил FieldByVar<T>.
 */
export function FieldByVarEditor<T>({
  value,
  onChange,
  variables,
  schema,
  id,
}: FieldByVarEditorProps<T>) {
  const rules = Array.isArray(value) ? value : []
  const variableNames = Object.keys(variables)
  const firstVarName = variableNames[0] ?? 'varName'

  const handleRuleChange = (index: number, nextRule: VarRule<T>) => {
    const nextRules = rules.map((rule, i) => (i === index ? nextRule : rule))
    onChange(nextRules as FieldByVar<T>)
  }

  const handleAddRule = () => {
    const newRule: VarRule<T> = {
      var: firstVarName,
      map: {},
      default: undefined,
    }
    const nextRules = [...rules, newRule]
    onChange(nextRules as FieldByVar<T>)
  }

  const handleRemoveRule = (index: number) => {
    const nextRules = rules.filter((_, i) => i !== index)
    onChange(nextRules as FieldByVar<T>)
  }

  return (
    <div className={styles.fieldByVarEditor}>
      <div className={styles.fieldByVarActions}>
        <Button type="button" size="sm" variant="outline" onClick={handleAddRule}>
          Добавить правило
        </Button>
      </div>
      <div className={styles.fieldByVarList}>
        {rules.map((rule, index) => (
          <div key={`${rule.var}-${index}`} className={styles.fieldByVarItem}>
            <Collapsible defaultOpen={false}>
              <div className={styles.fieldByVarHeader}>
                <CollapsibleTrigger asChild>
                  <button type="button" className={styles.fieldByVarTrigger}>
                    <div className={styles.fieldByVarTitle}>
                      Правило
                      {' '}
                      {index + 1}
                      {' '}
                      (var:
                      {' '}
                      {rule.var}
                      )
                    </div>
                    <ChevronDown className={styles.fieldByVarChevron} />
                  </button>
                </CollapsibleTrigger>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => handleRemoveRule(index)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
              <CollapsibleContent className={styles.fieldByVarContent}>
                <VarRuleEditor
                  value={rule}
                  onChange={nextRule => handleRuleChange(index, nextRule)}
                  variables={variables}
                  schema={schema}
                  id={`${id}-rule-${index}`}
                />
              </CollapsibleContent>
            </Collapsible>
          </div>
        ))}
        {rules.length === 0 && (
          <div className={styles.inspectorHint}>
            Добавьте правило, чтобы настроить выбор значения по переменной.
          </div>
        )}
      </div>
    </div>
  )
}
