/**
 * Типы для модуля prerender BDUI.
 * Поддержка серверных директив (@condition, @if*, @foreach, {var,map,default}, @refs).
 */

/**
 * Окружение для prerender.
 */
export interface PrerenderEnv {
  /**
   * Mock payload данных (используется для @refs).
   */
  data: Record<string, JsonValue>
  /**
   * Серверные переменные.
   */
  vars: Record<string, JsonValue>
  /**
   * Режим выполнения.
   */
  mode: 'preview' | 'prod'
  /**
   * Режим отладки с трейсами шагов.
   */
  debug?: boolean
}

/**
 * JSON-совместимые типы значений.
 */
export type JsonValue
  = { [key: string]: JsonValue }
    | JsonValue[]
    | boolean
    | null
    | number
    | string

/**
 * Узел шаблона.
 */
export interface TemplateNode {
  /**
   * Идентификатор узла (для overrides).
   */
  id: string
  /**
   * Тип компонента.
   */
  type: string
  /**
   * Дочерние элементы.
   */
  items?: any[]
  /**
   * Произвольные свойства компонента.
   */
  [key: string]: any
}

/**
 * Ссылка на шаблон с overrides.
 */
export interface TemplateRef {
  /**
   * Имя шаблона.
   */
  template_name: string
  /**
   * Идентификатор (опциональный).
   */
  id?: string
  /**
   * Overrides, ключом является id узла из шаблона.
   */
  [nodeId: string]: any
}

/**
 * Entry (входная точка) с возможным @condition.
 */
export interface Entry extends TemplateRef {
  /**
   * Условие для включения entry.
   */
  '@condition'?: string
}

/**
 * Контракт BDUI (входные данные).
 */
export interface Contract {
  /**
   * Набор шаблонов по имени.
   */
  templates: Record<string, TemplateNode>
  /**
   * Список entries.
   */
  entries: Entry[]
}

/**
 * Разрешённый контракт после prerender.
 */
export interface ContractResolved {
  /**
   * Шаблоны без серверных директив.
   */
  templates: Record<string, TemplateNode>
  /**
   * Разрешённые entries без @condition.
   */
  entries: TemplateRef[]
}

/**
 * Директива @if.
 */
export interface IfDirective {
  '@if': [string, JsonValue, JsonValue?] // [condition, then, else?]
}

/**
 * Директива @if_ctx.
 */
export interface IfCtxDirective {
  '@if_ctx': [string, JsonValue, JsonValue?] // [sourceKey, then, else?]
}

/**
 * Директива @foreach.
 */
export interface ForeachDirective {
  '@foreach': [string, string, JsonValue] // [sourceKey, targetField, itemTemplate]
}

/**
 * Директива {var, map, default}.
 */
export interface VarMapDirective {
  var: string
  map: Record<string, JsonValue>
  default?: JsonValue
}

/**
 * Контекст для разрешения референсов.
 */
export interface ResolveContext {
  /**
   * Текущий объект для @refs (ctx).
   */
  ctx: Record<string, JsonValue> | null
  /**
   * Mock payload данные.
   */
  data: Record<string, JsonValue>
  /**
   * Серверные переменные.
   */
  vars: Record<string, JsonValue>
}

/**
 * Ошибка prerender.
 */
export class PrerenderError extends Error {
  details: {
    entryIndex?: number
    templateName?: string
    nodeId?: string
    directive?: string
    key?: string
  }

  constructor(
    message: string,
    details: {
      entryIndex?: number
      templateName?: string
      nodeId?: string
      directive?: string
      key?: string
    } = {},
  ) {
    super(message)
    this.name = 'PrerenderError'
    this.details = details
  }
}

/**
 * Проверяет, является ли значение директивой @if.
 */
export function isIfDirective(value: unknown): value is IfDirective {
  return (
    typeof value === 'object'
    && value !== null
    && '@if' in value
    && Array.isArray((value as IfDirective)['@if'])
  )
}

/**
 * Проверяет, является ли значение директивой @if_ctx.
 */
export function isIfCtxDirective(value: unknown): value is IfCtxDirective {
  return (
    typeof value === 'object'
    && value !== null
    && '@if_ctx' in value
    && Array.isArray((value as IfCtxDirective)['@if_ctx'])
  )
}

/**
 * Проверяет, является ли значение директивой @foreach.
 */
export function isForeachDirective(value: unknown): value is ForeachDirective {
  return (
    typeof value === 'object'
    && value !== null
    && '@foreach' in value
    && Array.isArray((value as ForeachDirective)['@foreach'])
  )
}

/**
 * Проверяет, является ли значение директивой {var,map,default}.
 */
export function isVarMapDirective(value: unknown): value is VarMapDirective {
  return (
    typeof value === 'object'
    && value !== null
    && 'var' in value
    && 'map' in value
    && typeof (value as VarMapDirective).map === 'object'
  )
}

/**
 * Проверяет, является ли значение ссылкой на шаблон.
 */
export function isTemplateRef(value: unknown): value is TemplateRef {
  return (
    typeof value === 'object'
    && value !== null
    && 'template_name' in value
    && !('type' in value)
  )
}

/**
 * Проверяет, является ли значение узлом шаблона.
 */
export function isTemplateNode(value: unknown): value is TemplateNode {
  return (
    typeof value === 'object'
    && value !== null
    && 'type' in value
    && 'id' in value
  )
}

/**
 * Проверяет, начинается ли строка с @if_.
 */
export function isIfVariantKey(key: string): boolean {
  return /^@if(?:_\w+)?$/.test(key)
}
