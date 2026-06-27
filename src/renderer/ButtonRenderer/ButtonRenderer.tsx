import type { ButtonProps } from '@/components/ui/button'
import { prepareComponent } from '@ok/bdui-renderer'
import { Button } from '@/components/ui/button'

/**
 * Кнопка в дереве конструктора.
 * @title Кнопка
 * @description Интерактивная кнопка для запуска действия.
 */
export interface ButtonNode extends ButtonProps {
  /**
   * Подпись кнопки.
   * @label Текст
   * @default Нажать
   * @placeholder Введите текст кнопки
   */
  label: string
}
type ButtonRendererProps = ButtonNode

export const ButtonRenderer = prepareComponent<ButtonNode, ButtonRendererProps>({
  component: ({ label, ...props }) => (
    <Button className="w-full" {...props}>{label}</Button>
  ),
})
