/**
 * Алиасы ключей пропсов для поддержки разных схем именования.
 */
export const builderPropKeyAliases: Record<string, string> = {
  minWidth: 'min_width',
  minHeight: 'min_height',
  contentMode: 'content_mode',
}

/**
 * Возвращает канонический ключ для записи значения в узел.
 */
export function mapBuilderPropKey(key: string): string {
  return builderPropKeyAliases[key] ?? key
}

/**
 * Выбирает ключ, по которому нужно читать и писать значение, учитывая алиасы.
 */
export function resolveBuilderPropKey(key: string, node: Record<string, unknown>): string {
  const alias = builderPropKeyAliases[key]
  if (alias && node[key] === undefined && node[alias] !== undefined) {
    return alias
  }

  return key
}
