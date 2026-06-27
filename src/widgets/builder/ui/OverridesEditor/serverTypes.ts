import type { JsonValue } from '@/bdui/prerender'

/**
 * Режимы значений для свойств.
 */
export type ValueMode = 'literal' | 'ref' | 'interpolated' | 'map' | 'if' | 'foreach' | 'if_ctx'

/**
 * Типы пресетов директив.
 */
export type DirectivePresetType = 'reference' | 'interpolation' | 'map' | 'if' | 'foreach' | 'if_ctx'

/**
 * Типы базовых шаблонов для foreach items.
 */
export type ForeachItemTemplateType = 'link' | 'icon' | 'media' | 'container' | 'custom'

/**
 * Конфигурация Reference пресета (@ref).
 */
export interface ReferencePresetConfig {
  type: 'reference'
  /**
   * Ключ переменной из ctx/serverData/serverVars.
   */
  key: string
}

/**
 * Конфигурация Interpolation пресета ($$@var$$).
 */
export interface InterpolationPresetConfig {
  type: 'interpolation'
  /**
   * Ключ переменной.
   */
  key: string
  /**
   * Префикс текста.
   */
  prefix?: string
  /**
   * Суффикс текста.
   */
  suffix?: string
}

/**
 * Конфигурация Map пресета ({var, map, default}).
 */
export interface MapPresetConfig {
  type: 'map'
  /**
   * Переменная для маппинга.
   */
  varKey: string
  /**
   * Карта значений (ключ → значение).
   */
  map: Record<string, JsonValue>
  /**
   * Значение по умолчанию.
   */
  defaultValue?: JsonValue
}

/**
 * Конфигурация If пресета (@if или @if_customName).
 */
export interface IfPresetConfig {
  type: 'if'
  /**
   * Имя директивы (по умолчанию "@if").
   */
  name: string
  /**
   * Условие (ключ из serverData/serverVars).
   */
  condition: string
  /**
   * NOT-флаг для инверсии условия.
   */
  not: boolean
  /**
   * Патч для then-ветки.
   */
  thenPatch: JsonValue
  /**
   * Патч для else-ветки (опционально).
   */
  elsePatch?: JsonValue
}

/**
 * Конфигурация Foreach пресета (@foreach).
 */
export interface ForeachPresetConfig {
  type: 'foreach'
  /**
   * Ключ массива из serverData.
   */
  sourceKey: string
  /**
   * Целевое поле (по умолчанию "items").
   */
  targetField: string
  /**
   * Шаблон элемента.
   */
  itemTemplate: ForeachItemTemplate
}

/**
 * Конфигурация IfCtx пресета (@if_ctx).
 */
export interface IfCtxPresetConfig {
  type: 'if_ctx'
  /**
   * Ключ из ctx.
   */
  sourceKey: string
  /**
   * Патч для then-ветки с ctx-refs.
   */
  thenPatch: JsonValue
  /**
   * Патч для else-ветки (опционально).
   */
  elsePatch?: JsonValue
}

/**
 * Общий тип конфигурации пресета.
 */
export type PresetConfig
  = | ReferencePresetConfig
    | InterpolationPresetConfig
    | MapPresetConfig
    | IfPresetConfig
    | ForeachPresetConfig
    | IfCtxPresetConfig

/**
 * Шаблон элемента для foreach.
 */
export interface ForeachItemTemplate {
  /**
   * Тип базового шаблона.
   */
  baseType: ForeachItemTemplateType
  /**
   * Поля шаблона (ключ → конфигурация значения).
   */
  fields: Record<string, ForeachItemFieldConfig>
}

/**
 * Конфигурация поля в шаблоне foreach item.
 */
export interface ForeachItemFieldConfig {
  /**
   * Режим значения.
   */
  mode: ValueMode
  /**
   * Значение в зависимости от режима.
   */
  value: JsonValue
}

/**
 * Предложение автодополнения.
 */
export interface AutocompleteSuggestion {
  /**
   * Ключ для вставки.
   */
  key: string
  /**
   * Человекочитаемая подпись.
   */
  label: string
  /**
   * Описание или тип значения.
   */
  description?: string
  /**
   * Категория (ctx, serverData, serverVars).
   */
  category: 'ctx' | 'serverData' | 'serverVars'
}

/**
 * Контекст для автодополнения.
 */
export interface AutocompleteContext {
  /**
   * Доступные ключи из ctx (для foreach item template).
   */
  ctxKeys: string[]
  /**
   * Доступные ключи из serverData.
   */
  serverDataKeys: string[]
  /**
   * Доступные ключи из serverVars.
   */
  serverVarsKeys: string[]
}

/**
 * Результат валидации директивы.
 */
export interface DirectiveValidation {
  /**
   * Директива валидна.
   */
  isValid: boolean
  /**
   * Сообщения об ошибках.
   */
  errors: string[]
  /**
   * Предупреждения.
   */
  warnings: string[]
}

/**
 * Превью разрешенного override.
 */
export interface OverridePreview {
  /**
   * ID узла.
   */
  nodeId: string
  /**
   * Разрешенные значения.
   */
  resolved: JsonValue
  /**
   * Неразрешенные ссылки.
   */
  unresolvedRefs: string[]
}

/**
 * Базовые шаблоны для foreach items.
 */
export const FOREACH_ITEM_TEMPLATES: Record<ForeachItemTemplateType, { label: string, description: string, defaultFields: Record<string, any> }> = {
  link: {
    label: 'Link Item',
    description: 'Ссылка с текстом и URL',
    defaultFields: {
      type: 'link',
      text: '',
      url: '',
    },
  },
  icon: {
    label: 'Icon Item',
    description: 'Иконка с опциональным текстом',
    defaultFields: {
      type: 'icon',
      icon: '',
      size: 24,
    },
  },
  media: {
    label: 'Media Item',
    description: 'Медиа-элемент (изображение/видео)',
    defaultFields: {
      type: 'media',
      src: '',
      alt: '',
    },
  },
  container: {
    label: 'Container Item',
    description: 'Контейнер с вложенными элементами',
    defaultFields: {
      type: 'container',
      items: [],
    },
  },
  custom: {
    label: 'Custom Item',
    description: 'Пользовательский элемент',
    defaultFields: {
      type: '',
    },
  },
}

/**
 * Директивы уровня узла (node-level directives).
 * Эти директивы размещаются прямо в override узла, не как свойство.
 * Пример: { "node_id": { "@foreach": [...] } }
 */
export const NODE_LEVEL_DIRECTIVES = ['@foreach', '@if', '@if_ctx'] as const
export type NodeLevelDirective = typeof NODE_LEVEL_DIRECTIVES[number]

/**
 * Проверяет, является ли ключ директивой уровня узла.
 */
export function isNodeLevelDirective(key: string): key is NodeLevelDirective {
  return NODE_LEVEL_DIRECTIVES.includes(key as NodeLevelDirective)
}
