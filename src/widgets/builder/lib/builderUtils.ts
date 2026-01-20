import type { BuilderMode } from '../model/types'
import type { BuilderEntry, BuilderNode } from '@/entities/builder'

/**
 * Параметры для вычисления безопасного индекса entry.
 */
export interface SelectedEntryIndexParams {
  /**
   * Текущий индекс выбранного entry, который может быть некорректным.
   */
  selectedEntryIndex: number | null
  /**
   * Текущий список entries.
   */
  entries: BuilderEntry[]
  /**
   * Активный режим редактора.
   */
  mode: BuilderMode
}

/**
 * Параметры для вычисления базового имени шаблона.
 */
export interface BaseTemplateNameParams {
  /**
   * Активный режим редактора.
   */
  mode: BuilderMode
  /**
   * Выбранный шаблон в режиме template.
   */
  selectedTemplate: string
  /**
   * Активный entry (если выбран).
   */
  selectedEntry: BuilderEntry | null
  /**
   * Набор доступных шаблонов.
   */
  templates: Record<string, BuilderNode>
  /**
   * Резервный шаблон, используемый при отсутствии выбранного.
   */
  fallbackTemplateName: string
}

/**
 * Возвращает безопасный индекс выбранного entry, не выходящий за границы массива.
 */
export function getSelectedEntryIndexSafe({
  selectedEntryIndex,
  entries,
  mode,
}: SelectedEntryIndexParams): number | null {
  if (
    selectedEntryIndex !== null
    && selectedEntryIndex >= 0
    && selectedEntryIndex < entries.length
  ) {
    return selectedEntryIndex
  }

  return mode === 'entry' && entries.length > 0 ? 0 : null
}

/**
 * Возвращает первый доступный шаблон, если он существует.
 */
export function getFallbackTemplateName(templates: Record<string, BuilderNode>): string {
  return Object.keys(templates)[0] ?? ''
}

/**
 * Определяет базовый шаблон для режима template или entry.
 */
export function getBaseTemplateName({
  mode,
  selectedTemplate,
  selectedEntry,
  templates,
  fallbackTemplateName,
}: BaseTemplateNameParams): string {
  if (mode === 'entry') {
    if (selectedEntry?.template_name && templates[selectedEntry.template_name]) {
      return selectedEntry.template_name
    }

    return fallbackTemplateName
  }

  return templates[selectedTemplate] ? selectedTemplate : fallbackTemplateName
}

/**
 * Формирует читаемую подпись TemplateRef для хлебных крошек.
 */
export function getTemplateRefLabel(templateName: string, templateRefId: string): string {
  const suffix = templateRefId.slice(-4)
  return `${templateName}#${suffix}`
}

/**
 * Создает уникальное имя для нового шаблона.
 */
export function getNextTemplateName(
  preferredName: string,
  templates: Record<string, BuilderNode>,
): string {
  if (!templates[preferredName]) {
    return preferredName
  }

  let index = 2
  let candidate = `${preferredName}-${index}`
  while (templates[candidate]) {
    index += 1
    candidate = `${preferredName}-${index}`
  }

  return candidate
}

/**
 * Создает новый entry с уникальным id.
 */
export function createEntry(templateName: string, createId: () => string): BuilderEntry {
  return {
    id: createId(),
    template_name: templateName,
  }
}
