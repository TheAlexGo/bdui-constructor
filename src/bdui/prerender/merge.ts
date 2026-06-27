/**
 * Функции для слияния объектов и применения патчей.
 */

import type { JsonValue } from './types'

/**
 * Глубоко клонирует JSON-значение.
 */
export function deepClone<T extends JsonValue>(value: T): T {
  if (value === null || value === undefined) {
    return value
  }

  if (Array.isArray(value)) {
    return value.map(item => deepClone(item)) as T
  }

  if (typeof value === 'object') {
    const cloned: Record<string, JsonValue> = {}
    for (const [key, val] of Object.entries(value)) {
      cloned[key] = deepClone(val as JsonValue)
    }
    return cloned as T
  }

  return value
}

/**
 * Глубоко сливает два объекта.
 * Правила:
 * - Примитивы: значение из patch заменяет base
 * - Массивы: patch заменяет base полностью
 * - Объекты: рекурсивное слияние ключей
 */
export function deepMerge(
  base: JsonValue,
  patch: JsonValue,
): JsonValue {
  // Если patch null/undefined, возвращаем base
  if (patch === null || patch === undefined) {
    return base
  }

  // Если base null/undefined, возвращаем patch
  if (base === null || base === undefined) {
    return deepClone(patch)
  }

  // Если типы разные, patch заменяет base
  if (typeof base !== typeof patch) {
    return deepClone(patch)
  }

  // Примитивы: patch заменяет
  if (typeof patch !== 'object') {
    return patch
  }

  // Массивы: patch заменяет полностью
  if (Array.isArray(patch)) {
    return deepClone(patch)
  }

  // Оба объекта: слияние ключей
  if (typeof base === 'object' && !Array.isArray(base)) {
    const merged: Record<string, JsonValue> = deepClone(base) as Record<string, JsonValue>

    for (const [key, value] of Object.entries(patch)) {
      if (key in merged) {
        merged[key] = deepMerge(merged[key], value as JsonValue)
      }
      else {
        merged[key] = deepClone(value as JsonValue)
      }
    }

    return merged
  }

  // Fallback
  return deepClone(patch)
}

/**
 * Применяет патч к объекту (слияние).
 */
export function applyPatch(
  target: Record<string, JsonValue>,
  patch: Record<string, JsonValue>,
): Record<string, JsonValue> {
  return deepMerge(target, patch) as Record<string, JsonValue>
}
