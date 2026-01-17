import type { ComponentProps } from 'react'
import { prepareComponent } from '@ok/bdui-renderer'
import { Badge } from '@/components/ui/badge.tsx'

/**
 * Бейдж в дереве конструктора.
 * @title Бейдж
 * @description Чипс для какой-то информации
 */
interface BadgeNode extends ComponentProps<typeof Badge> {
  /**
   * Подпись бейджа.
   * @label Текст
   * @default Badge
   * @placeholder Введите текст бейджа
   */
  label: string
  /**
   * Хуйня.
   * @label Ебалашка
   * @default false
   * @placeholder Какая-то хуйня
   */
  test: boolean
}
type BadgeRendererProps = BadgeNode

export const BadgeRenderer = prepareComponent<BadgeNode, BadgeRendererProps>({
  component: ({ label, ...props }) => {
    return (
      <Badge {...props}>
        {label}
      </Badge>
    )
  },
})
