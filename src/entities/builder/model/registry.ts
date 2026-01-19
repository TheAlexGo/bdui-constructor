import type { BuilderComponentMeta, BuilderComponentType } from './types'
import { builderComponentsByType as generatedComponentsByType, builderComponentsRegistry as generatedRegistry } from './generatedRegistry'

/**
 * Описание компонента для вставки другого шаблона.
 */
const templateComponentMeta: BuilderComponentMeta = {
  type: 'template',
  title: 'Шаблон',
  description: 'Вставляет другой шаблон в текущую структуру.',
  isContainer: false,
  props: [
    {
      key: 'template_name',
      label: 'Шаблон',
      description: 'Имя шаблона, который нужно переиспользовать.',
      control: 'select',
      placeholder: 'Выберите шаблон',
    },
  ],
}

/**
 * Общий список компонентов, включая специальные элементы конструктора.
 */
export const builderComponentsRegistry = [...generatedRegistry, templateComponentMeta]

/**
 * Быстрый доступ к метаданным по типу компонента.
 */
export const builderComponentsByType: Record<BuilderComponentType, BuilderComponentMeta> = {
  ...generatedComponentsByType,
  [templateComponentMeta.type]: templateComponentMeta,
}
