import type { InputProps } from '@/components/ui/input.tsx'
import { prepareComponent } from '@ok/bdui-renderer'
import { Input } from '@/components/ui/input.tsx'

/**
 * Поле ввода в дереве конструктора.
 * @title Поле ввода
 * @description Однострочное поле ввода для пользователя.
 */
export interface InputNode extends Omit<InputProps, 'type'> {
  /**
   * Определяет формат вводимых данных.
   * @label Тип поля
   * @default text
   * @control select
   * @option text | Текст | Стандартный текстовый ввод.
   * @option email | Email | Проверка email-формата.
   * @option password | Пароль | Скрывает вводимые символы.
   * @option number | Число | Разрешены только числа.
   */
  inputType?: InputProps['type']
}
type InputRendererProps = InputNode & {
  type?: InputProps['type']
}

export const InputRenderer = prepareComponent<InputNode, InputRendererProps>({
  component: ({ ...props }) => {
    return <Input {...props} />
  },
  adapter: {
    inputType: {
      key: 'type',
    },
  },
})
