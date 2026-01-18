import type { TemplateRef, Var } from '@ok/bdui-renderer'

/**
 * Типы компонентов, доступных в конструкторе.
 * Определяются динамически на основе сгенерированной схемы.
 */
export type BuilderComponentType = string

/**
 * Описание возможного типа контролов для редактирования пропсов.
 * Позволяет маппить поля интерфейса на конкретные UI-компоненты.
 */
export type BuilderPropControl = 'text' | 'number' | 'boolean' | 'select' | 'textarea' | 'json' | 'group' | 'color' | 'shadow' | 'size'

/**
 * Описание одного варианта значения для селектов.
 */
export interface BuilderPropOption {
  /**
   * Значение, которое будет записано в JSON-дерево.
   */
  value: string
  /**
   * Человекочитаемая подпись варианта.
   */
  label: string
  /**
   * Подсказка, которая объясняет назначение опции.
   */
  description?: string
  /**
   * Признак недоступного варианта для выбора.
   */
  disabled?: boolean
}

/**
 * Метаданные одного пропса компонента, чтобы показать его в инспекторе.
 */
export interface BuilderPropSchema {
  /**
   * Ключ свойства в JSON-узле.
   */
  key: string
  /**
   * Название свойства для UI-инспектора.
   */
  label: string
  /**
   * Подробное описание свойства, выводится рядом с контролом.
   */
  description: string
  /**
   * Тип контрола для редактирования.
   */
  control: BuilderPropControl
  /**
   * Вложенные поля для составных объектов.
   */
  fields?: BuilderPropSchema[]
  /**
   * Список допустимых вариантов для select-контрола.
   */
  options?: BuilderPropOption[]
  /**
   * Значение по умолчанию для нового узла.
   */
  defaultValue?: string | number | boolean
  /**
   * Подсказка в поле ввода.
   */
  placeholder?: string
  /**
   * Минимальное значение для числового поля.
   */
  min?: number
  /**
   * Максимальное значение для числового поля.
   */
  max?: number
  /**
   * Шаг для числового поля.
   */
  step?: number
}

/**
 * Метаданные компонента в registry конструктора.
 */
export interface BuilderComponentMeta {
  /**
   * Уникальный тип компонента, совпадает с ключом в registry рендера.
   */
  type: BuilderComponentType
  /**
   * Заголовок компонента, отображаемый в палитре.
   */
  title: string
  /**
   * Краткое описание назначения компонента.
   */
  description: string
  /**
   * Признак контейнера, который может содержать дочерние элементы.
   */
  isContainer: boolean
  /**
   * Описание всех доступных пропсов для редактора.
   */
  props: BuilderPropSchema[]
}

/**
 * Узел дерева конструктора.
 * Дополнительные поля описывают свойства компонента и редактируются в инспекторе.
 */
export interface BuilderNode {
  /**
   * Локальный идентификатор узла, используется только внутри конструктора.
   */
  id: string
  /**
   * Тип компонента, который будет использован при рендере.
   */
  type: BuilderComponentType
  /**
   * Имя шаблона, если узел является ссылкой на другой template.
   */
  template_name?: string
  /**
   * Дочерние элементы для контейнерных узлов.
   */
  items?: BuilderNode[]
  /**
   * Признак сворачивания узла в дереве конструктора.
   */
  collapsed?: boolean
  /**
   * Дополнительные свойства, которые прокидываются в компонент.
   */
  [key: string]: unknown
}

/**
 * Узел, который экспортируется в JSON без внутренних идентификаторов.
 */
export interface BuilderTemplateNode {
  /**
   * Тип компонента, который должен быть отрендерен.
   * Не используется, если задано поле template_name.
   */
  type?: BuilderComponentType
  /**
   * Имя шаблона для переиспользования, заменяет поле type.
   */
  template_name?: string
  /**
   * Идентификатор узла, используемый для привязки в entries.
   */
  id?: string
  /**
   * Дочерние элементы, если компонент является контейнером.
   */
  items?: BuilderTemplateNode[]
  /**
   * Произвольные свойства компонента.
   */
  [key: string]: unknown
}

/**
 * JSON-структура, которая используется для копирования и загрузки.
 */
export interface BuilderSerializedTree {
  /**
   * Набор шаблонов, описывающих дерево UI.
   */
  templates: Record<string, BuilderTemplateNode>
  /**
   * Список входных точек для рендера.
   */
  entries: BuilderEntry[]
  /**
   * Переменные, доступные в шаблонах (пока не используются, но сохраняются).
   */
  variables: Record<string, Var>
}

/**
 * Полное состояние конструктора для сериализации и восстановления.
 */
export interface BuilderState {
  /**
   * Набор шаблонов с деревьями узлов.
   */
  templates: Record<string, BuilderNode>
  /**
   * Список входных точек рендера.
   */
  entries: BuilderEntry[]
  /**
   * Переменные, доступные в шаблонах.
   */
  variables: Record<string, Var>
}

/**
 * Описание записи входной точки, поле template_name следует контракту BDUI.
 */
export interface BuilderEntry extends TemplateRef {
  /**
   * Имя шаблона, которое ожидает внешний рендерер BDUI.
   */
  template_name: TemplateRef['template_name']
}

/**
 * Результат поиска узла по id, включая родителя и позицию.
 */
export interface BuilderNodeLocation {
  /**
   * Найденный узел.
   */
  node: BuilderNode
  /**
   * Родительский узел, если он существует.
   */
  parent: BuilderNode | null
  /**
   * Индекс узла внутри массива items родителя.
   */
  index: number
}
