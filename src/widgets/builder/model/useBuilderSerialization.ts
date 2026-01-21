import type { Var } from '@ok/bdui-renderer'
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
   * Переменные, доступные в шаблонах.
   */
  variables: Record<string, Var>
  /**
   * Активный режим конструктора.
   */
  mode: BuilderMode
  /**
   * Имя активного шаблона для режима template.
   */
  activeTemplateName: string
  /**
   * Активное дерево
   */
  activeTree: BuilderNode
}

/**
 * Сериализует дерево и подготавливает пропсы для рендера превью.
 */
export function useBuilderSerialization({
  templates,
  entries,
  variables,
  // mode,
  activeTemplateName,
  activeTree,
}: BuilderSerializationParams) {
  const actionsRegistry = useMemo(() => new ActionsRegistry(), [])

  const virtualTemplateKey = `__${activeTemplateName}__`
  const virtualTemplateForPreview = useMemo(() => ({
    [virtualTemplateKey]: activeTree,
  }), [activeTree, virtualTemplateKey])

  const serializedTree = useMemo(
    () => buildSerializedTree({ ...templates, ...virtualTemplateForPreview }, entries, variables),
    [entries, templates, variables, virtualTemplateForPreview],
  )

  const previewEntries = useMemo<BuilderEntry[]>(() => {
    // Если нужно показывать всё дерево сразу, то расскоментировать
    // if (mode === 'entry') {
    //   return serializedTree.entries
    // }

    if (!activeTemplateName) {
      return []
    }

    return [{ id: `preview-${activeTemplateName}`, template_name: virtualTemplateKey }]
  }, [activeTemplateName, virtualTemplateKey])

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
