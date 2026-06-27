import type { Item, NodeBinding, TemplateDef, TemplateRef, Var } from '@ok/bdui-renderer'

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
   * Дочерние элементы для контейнерных узлов.
   */
  items?: BuilderItem[]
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
 * Нода-шаблон (ссылка на TemplateDef) для дерева конструктора.
 * Хранит overrides и используется в UI как отдельный тип элемента.
 */
export interface BuilderTemplateRef extends TemplateRef {
  /**
   * Локальный идентификатор для выделения и DnD в конструкторе.
   */
  id?: string
}

/**
 * Элемент дерева конструктора: либо обычный узел, либо ссылка на шаблон.
 */
export type BuilderItem = BuilderNode | BuilderTemplateRef

/**
 * Узел, который экспортируется в JSON без внутренних идентификаторов.
 */
export type BuilderTemplateNode = TemplateDef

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
  /**
   * Уникальный идентификатор entry для DnD и привязки.
   */
  id: string
}

/**
 * Результат поиска узла по id, включая родителя и позицию.
 */
export interface BuilderNodeLocation {
  /**
   * Найденный узел.
   */
  node: BuilderItem
  /**
   * Родительский узел, если он существует.
   */
  parent: BuilderNode | null
  /**
   * Индекс узла внутри массива items родителя.
   */
  index: number
}

/**
 * Контекст редактирования для навигации по overrides.
 */
export interface BuilderEditContext {
  /**
   * Тип текущего уровня редактирования.
   */
  kind: 'entries' | 'template' | 'override'
  /**
   * Имя корневого шаблона цепочки, запрещённое для выбора ниже.
   */
  rootTemplateName: string
  /**
   * Имя шаблона, которое отображается на этом уровне.
   */
  templateName: string
  /**
   * Человекочитаемая подпись для breadcrumbs.
   */
  label: string
  /**
   * Идентификатор TemplateRef, если редактируется overrides.
   */
  templateRefId?: string
}

/**
 * Проверяет, что элемент является ссылкой на шаблон (TemplateRef).
 */
export function isTemplateRef(item: Item | BuilderItem): item is TemplateRef {
  return 'template_name' in item && !('type' in item)
}

/**
 * Проверяет, что элемент является описанием шаблона (TemplateDef).
 */
export function isTemplateDef(item: Item | BuilderItem): item is TemplateDef {
  return 'type' in item
}

/**
 * Проверяет, что элемент является узлом конструктора (BuilderNode).
 */
export function isBuilderNode(item: BuilderItem): item is BuilderNode {
  return 'type' in item
}

/**
 * Возвращает NodeBinding, если override в TemplateRef хранится как объект.
 */
export function getNodeBinding(value: TemplateRef[string]): NodeBinding | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }

  return value as NodeBinding
}
