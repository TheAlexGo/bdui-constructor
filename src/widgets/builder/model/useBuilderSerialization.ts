import type { BuilderMode } from './types'
import type { BuilderEntry, BuilderNode } from '@/entities/builder'
import { ActionsRegistry } from '@ok/bdui-renderer'
import { useMemo } from 'react'
import { buildSerializedTree } from '@/entities/builder'
import { componentsRegistry } from '@/renderer'

/**
 * Параметры для сериализации дерева и подготовки пропсов рендера.
 */
export interface BuilderSerializationParams {
  /**
   * Набор шаблонов конструктора.
   */
  templates: Record<string, BuilderNode>
  /**
   * Список entries.
   */
  entries: BuilderEntry[]
  /**
   * Активный режим конструктора.
   */
  mode: BuilderMode
  /**
   * Имя активного шаблона для режима template.
   */
  activeTemplateName: string
}

/**
 * Сериализует дерево и подготавливает пропсы для рендера превью.
 */
export function useBuilderSerialization({
  templates,
  entries,
  mode,
  activeTemplateName,
}: BuilderSerializationParams) {
  const actionsRegistry = useMemo(() => new ActionsRegistry(), [])

  const serializedTree = useMemo(
    () => buildSerializedTree(templates, entries),
    [entries, templates],
  )

  const previewEntries = useMemo<BuilderEntry[]>(() => {
    if (mode === 'entry') {
      return serializedTree.entries
    }

    if (!activeTemplateName) {
      return []
    }

    return [{ id: `preview-${activeTemplateName}`, template_name: activeTemplateName }]
  }, [activeTemplateName, mode, serializedTree.entries])

  const rendererProps = useMemo(() => ({
    componentsRegistry,
    actionsRegistry,
    templates: serializedTree.templates,
    entries: previewEntries,
    variables: serializedTree.variables,
  }), [actionsRegistry, previewEntries, serializedTree])

  return {
    actionsRegistry,
    serializedTree,
    previewEntries,
    rendererProps,
  }
}
