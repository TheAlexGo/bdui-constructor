import { prepareComponent } from '@ok/bdui-renderer'

/**
 * Контейнер для группировки элементов.
 * @title Контейнер
 * @description Группирует элементы и задает направление и отступы между ними.
 */
export interface ContainerNode {
  /**
   * Определяет направление, в котором будут располагаться дочерние элементы.
   * @label Направление
   * @default vertical
   * @control select
   * @option vertical | Вертикально | Элементы располагаются сверху вниз.
   * @option horizontal | Горизонтально | Элементы располагаются слева направо.
   */
  orientation?: 'vertical' | 'horizontal'
  /**
   * Количество пикселей между дочерними блоками.
   * @label Отступ между элементами
   * @default 16
   * @min 0
   * @step 1
   */
  spacing?: number
  /**
   * Дочерние элементы контейнера.
   */
  children?: unknown
}

export const ContainerRenderer = prepareComponent<ContainerNode, ContainerNode>({
  component: ({ children }) => children,
  adapter: {
    isContainer: true,
  },
})
