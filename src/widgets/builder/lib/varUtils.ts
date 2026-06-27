import type { FieldByVar, Var, VarRule } from '@ok/bdui-renderer'

/**
 * Типы режимов редактирования свойств с переменными.
 */
export type VarMode = 'static' | 'interpolation' | 'mapping' | 'array'

/**
 * Маркер переменной в строке (например, $$varName$$).
 */
type VarMarker = `$$${string}$$`

/**
 * Проверяет, является ли значение маркером переменной.
 */
export function isVarMarker(value: unknown): value is VarMarker {
  return typeof value === 'string' && /^\$\$.+\$\$$/.test(value)
}

/**
 * Проверяет, является ли значение правилом выбора по переменной.
 */
export function isVarRule<T>(value: unknown): value is VarRule<T> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false
  }

  const obj = value as Record<string, unknown>
  return typeof obj.var === 'string'
}

/**
 * Проверяет, является ли значение массивом правил.
 */
export function isFieldByVar<T>(value: unknown): value is FieldByVar<T> {
  if (!Array.isArray(value)) {
    return false
  }

  return value.every(item => isVarRule(item))
}

/**
 * Определяет текущий режим редактирования на основе значения.
 */
export function detectVarMode(value: unknown): VarMode {
  if (isFieldByVar(value)) {
    return 'array'
  }

  if (isVarRule(value)) {
    return 'mapping'
  }

  if (isVarMarker(value)) {
    return 'interpolation'
  }

  return 'static'
}

/**
 * Конвертирует значение в выбранный режим переменных.
 */
export function convertToVarMode<T>(
  value: unknown,
  mode: VarMode,
  variables: Record<string, Var>,
): unknown {
  const variableNames = Object.keys(variables)
  const firstVarName = variableNames[0] ?? 'varName'

  switch (mode) {
    case 'static':
      // Извлекаем статическое значение из текущего режима
      if (isVarMarker(value)) {
        return ''
      }
      if (isVarRule(value)) {
        return value.default
      }
      if (isFieldByVar(value) && Array.isArray(value) && value.length > 0) {
        return value[0].default
      }
      return value

    case 'interpolation':
      // Создаем плейсхолдер
      return `$$${firstVarName}$$` as VarMarker

    case 'mapping':
      // Создаем одно правило
      return {
        var: firstVarName,
        map: {},
        default: typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
          ? (value as T)
          : undefined,
      } satisfies VarRule<T>

    case 'array':
      // Создаем массив из одного правила
      return [
        {
          var: firstVarName,
          map: {},
          default: typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
            ? (value as T)
            : undefined,
        },
      ] satisfies FieldByVar<T>

    default:
      return value
  }
}

/**
 * Извлекает имена переменных из строки с плейсхолдерами.
 */
export function extractVarNames(text: string): string[] {
  const regex = /\$\$([^$]+)\$\$/g
  const matches: string[] = []
  let match: RegExpExecArray | null

  // eslint-disable-next-line no-cond-assign
  while ((match = regex.exec(text)) !== null) {
    matches.push(match[1])
  }

  return matches
}

/**
 * Вставляет маркер переменной в текущую позицию курсора или в конец строки.
 */
export function insertVarMarker(text: string, varName: string, position?: number): string {
  const marker = `$$${varName}$$`

  if (position === undefined) {
    return `${text}${marker}`
  }

  return text.slice(0, position) + marker + text.slice(position)
}

export function formatValue(value: unknown): string {
  if (value === null || value === undefined) {
    return 'null'
  }

  if (typeof value === 'string') {
    return `"${value}"`
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  return String(value)
}
