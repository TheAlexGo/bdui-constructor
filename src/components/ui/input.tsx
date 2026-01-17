import * as React from 'react'

import { cn } from '@/lib/utils'

/**
 * Поле ввода в дереве конструктора.
 * @title Поле ввода
 * @description Однострочное поле ввода для пользователя.
 */
export interface InputProps extends React.ComponentProps<'input'> {
  /**
   * Текст, который отображается, когда поле пустое.
   * @label Подсказка
   * @default Введите значение
   * @placeholder Например: Email
   */
  placeholder?: string
  /**
   * Запрещает ввод пользователю.
   * @label Отключено
   * @default false
   */
  disabled?: boolean
  /**
   * Текст, который будет показан в поле при первом рендере.
   * @label Значение по умолчанию
   * @default ""
   * @placeholder Введите значение по умолчанию
   */
  defaultValue?: string
}

function Input({ className, type, children, ...props }: InputProps) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]',
        'aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
