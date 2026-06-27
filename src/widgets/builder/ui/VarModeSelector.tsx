import type { VarMode } from '../lib/varUtils'

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface VarModeSelectorProps {
  /**
   * Текущий режим редактирования.
   */
  mode: VarMode
  /**
   * Коллбек изменения режима.
   */
  onChange: (mode: VarMode) => void
  /**
   * ID для контрола.
   */
  id?: string
}

/**
 * Переключатель режима редактирования свойств (статическое значение, интерполяция, маппинг, массив правил).
 */
export function VarModeSelector({ mode, onChange, id }: VarModeSelectorProps) {
  return (
    <Select value={mode} onValueChange={(value: VarMode) => onChange(value)}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="static">Статическое значение</SelectItem>
        <SelectItem value="interpolation">Интерполяция ($$var$$)</SelectItem>
        <SelectItem value="mapping">Маппинг (VarRule)</SelectItem>
        <SelectItem value="array">Массив правил (FieldByVar)</SelectItem>
      </SelectContent>
    </Select>
  )
}
