import type { DirectiveValidation } from './serverTypes'
import type { JsonValue } from '@/bdui/prerender'

/**
 * Валидация @foreach директивы.
 */
export function validateForeachDirective(value: JsonValue): DirectiveValidation {
  const errors: string[] = []
  const warnings: string[] = []

  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    errors.push('@foreach должна быть объектом')
    return { isValid: false, errors, warnings }
  }

  const obj = value as Record<string, any>

  if (!('@foreach' in obj)) {
    errors.push('Отсутствует ключ @foreach')
    return { isValid: false, errors, warnings }
  }

  const foreachValue = obj['@foreach']

  if (!Array.isArray(foreachValue)) {
    errors.push('@foreach должна быть массивом')
    return { isValid: false, errors, warnings }
  }

  if (foreachValue.length !== 3) {
    errors.push('@foreach должна содержать ровно 3 элемента: [sourceKey, targetField, itemTemplate]')
    return { isValid: false, errors, warnings }
  }

  const [sourceKey, targetField, itemTemplate] = foreachValue

  if (typeof sourceKey !== 'string' || !sourceKey) {
    errors.push('sourceKey должен быть непустой строкой')
  }

  if (typeof targetField !== 'string' || !targetField) {
    errors.push('targetField должен быть непустой строкой')
  }

  if (typeof itemTemplate !== 'object' || itemTemplate === null) {
    errors.push('itemTemplate должен быть объектом')
  }
  else if (Object.keys(itemTemplate).length === 0) {
    warnings.push('itemTemplate пуст, результат будет пустым массивом')
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  }
}

/**
 * Валидация @if директивы.
 */
export function validateIfDirective(value: JsonValue, directiveName: string): DirectiveValidation {
  const errors: string[] = []
  const warnings: string[] = []

  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    errors.push(`${directiveName} должна быть объектом`)
    return { isValid: false, errors, warnings }
  }

  const obj = value as Record<string, any>

  if (!(directiveName in obj)) {
    errors.push(`Отсутствует ключ ${directiveName}`)
    return { isValid: false, errors, warnings }
  }

  const ifValue = obj[directiveName]

  if (!Array.isArray(ifValue)) {
    errors.push(`${directiveName} должна быть массивом`)
    return { isValid: false, errors, warnings }
  }

  if (ifValue.length < 2 || ifValue.length > 3) {
    errors.push(`${directiveName} должна содержать 2-3 элемента: [condition, thenPatch, elsePatch?]`)
    return { isValid: false, errors, warnings }
  }

  const [condition, thenPatch, elsePatch] = ifValue

  if (typeof condition !== 'string' || !condition) {
    errors.push('condition должно быть непустой строкой')
  }

  if (typeof thenPatch !== 'object' || thenPatch === null || Array.isArray(thenPatch)) {
    errors.push('thenPatch должен быть объектом')
  }

  if (elsePatch !== undefined && (typeof elsePatch !== 'object' || elsePatch === null || Array.isArray(elsePatch))) {
    errors.push('elsePatch должен быть объектом или undefined')
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  }
}

/**
 * Валидация @if_ctx директивы.
 */
export function validateIfCtxDirective(value: JsonValue): DirectiveValidation {
  const errors: string[] = []
  const warnings: string[] = []

  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    errors.push('@if_ctx должна быть объектом')
    return { isValid: false, errors, warnings }
  }

  const obj = value as Record<string, any>

  if (!('@if_ctx' in obj)) {
    errors.push('Отсутствует ключ @if_ctx')
    return { isValid: false, errors, warnings }
  }

  const ifCtxValue = obj['@if_ctx']

  if (!Array.isArray(ifCtxValue)) {
    errors.push('@if_ctx должна быть массивом')
    return { isValid: false, errors, warnings }
  }

  if (ifCtxValue.length < 2 || ifCtxValue.length > 3) {
    errors.push('@if_ctx должна содержать 2-3 элемента: [sourceKey, thenPatch, elsePatch?]')
    return { isValid: false, errors, warnings }
  }

  const [sourceKey, thenPatch, elsePatch] = ifCtxValue

  if (typeof sourceKey !== 'string' || !sourceKey) {
    errors.push('sourceKey должен быть непустой строкой')
  }

  if (typeof thenPatch !== 'object' || thenPatch === null || Array.isArray(thenPatch)) {
    errors.push('thenPatch должен быть объектом')
  }

  if (elsePatch !== undefined && (typeof elsePatch !== 'object' || elsePatch === null || Array.isArray(elsePatch))) {
    errors.push('elsePatch должен быть объектом или undefined')
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  }
}

/**
 * Валидация {var, map, default} директивы.
 */
export function validateMapDirective(value: JsonValue): DirectiveValidation {
  const errors: string[] = []
  const warnings: string[] = []

  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    errors.push('Map директива должна быть объектом')
    return { isValid: false, errors, warnings }
  }

  const obj = value as Record<string, any>

  if (!('var' in obj)) {
    errors.push('Отсутствует поле "var"')
  }
  else if (typeof obj.var !== 'string' || !obj.var) {
    errors.push('Поле "var" должно быть непустой строкой')
  }

  if (!('map' in obj)) {
    errors.push('Отсутствует поле "map"')
  }
  else if (typeof obj.map !== 'object' || obj.map === null || Array.isArray(obj.map)) {
    errors.push('Поле "map" должно быть объектом')
  }
  else if (Object.keys(obj.map).length === 0) {
    warnings.push('Поле "map" пустое, будет использоваться только default значение')
  }

  if ('default' in obj && obj.default === undefined) {
    warnings.push('Поле "default" установлено, но значение undefined')
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  }
}

/**
 * Автоматическая валидация значения на основе его типа.
 */
export function validateDirectiveValue(value: JsonValue): DirectiveValidation {
  // Определяем тип директивы
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const obj = value as Record<string, any>

    if ('@foreach' in obj) {
      return validateForeachDirective(value)
    }

    if ('@if_ctx' in obj) {
      return validateIfCtxDirective(value)
    }

    const ifKey = Object.keys(obj).find(k => k.startsWith('@if'))
    if (ifKey) {
      return validateIfDirective(value, ifKey)
    }

    if ('var' in obj && 'map' in obj) {
      return validateMapDirective(value)
    }
  }

  // Если не распознали директиву, считаем валидной
  return {
    isValid: true,
    errors: [],
    warnings: [],
  }
}

/**
 * Форматирование результата валидации для отображения.
 */
export function formatValidationResult(validation: DirectiveValidation): string {
  const parts: string[] = []

  if (validation.errors.length > 0) {
    parts.push('❌ Ошибки:')
    validation.errors.forEach((err) => {
      parts.push(`  • ${err}`)
    })
  }

  if (validation.warnings.length > 0) {
    parts.push('⚠️  Предупреждения:')
    validation.warnings.forEach((warn) => {
      parts.push(`  • ${warn}`)
    })
  }

  if (validation.isValid && validation.warnings.length === 0) {
    parts.push('✅ Валидация пройдена')
  }

  return parts.join('\n')
}
