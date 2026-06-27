import type { Dispatch, SetStateAction } from 'react'
import type { BuilderContextTreeData, BuilderInspectorTarget } from './types'
import type { BuilderEditContext, BuilderEntry, BuilderNode } from '@/entities/builder'
import { useCallback, useMemo, useState } from 'react'
import { buildVirtualTree, findNodeById, isTemplateRef } from '@/entities/builder'
import { getTemplateRefLabel } from '../lib/builderUtils'

/**
 * Параметры для управления стеком контекстов конструктора.
 */
export interface BuilderContextStackParams {
  /**
   * Набор доступных шаблонов.
   */
  templates: Record<string, BuilderNode>
  /**
   * Выбранный entry, если режим entry активен.
   */
  selectedEntry: BuilderEntry | null
  /**
   * Идентификатор выбранного узла дерева.
   */
  selectedId: string
  /**
   * Базовое имя шаблона для fallback-логики.
   */
  baseTemplateName: string
  /**
   * Сеттер выбранного узла.
   */
  setSelectedId: Dispatch<SetStateAction<string>>
  /**
   * Сеттер цели инспектора.
   */
  setInspectorTarget: Dispatch<SetStateAction<BuilderInspectorTarget>>
}

/**
 * Управляет контекстами редактирования overrides и вычисляет активные данные дерева.
 */
export function useBuilderContextStack({
  templates,
  selectedEntry,
  selectedId,
  baseTemplateName,
  setSelectedId,
  setInspectorTarget,
}: BuilderContextStackParams) {
  const [editContextStack, setEditContextStack] = useState<BuilderEditContext[]>(() => ([
    {
      kind: 'template',
      rootTemplateName: 'root',
      templateName: 'root',
      label: 'root',
    },
  ]))

  const contextTreeStack = useMemo<BuilderContextTreeData[]>(() => {
    if (editContextStack.length === 0) {
      return []
    }

    const stackData: BuilderContextTreeData[] = []
    const baseContext = editContextStack[0]
    const baseTemplate = templates[baseContext.templateName]
    if (!baseTemplate) {
      return []
    }

    if (baseContext.kind === 'template') {
      stackData.push({ tree: baseTemplate, ownerMap: null, overrides: null })
    }
    else {
      if (!selectedEntry) {
        return []
      }
      const baseVirtual = buildVirtualTree(baseTemplate, selectedEntry)
      stackData.push({ tree: baseVirtual.tree, ownerMap: baseVirtual.ownerMap, overrides: selectedEntry })
    }

    for (let index = 1; index < editContextStack.length; index += 1) {
      const context = editContextStack[index]
      const parent = stackData[index - 1]
      if (!context.templateRefId || !parent) {
        break
      }

      const parentRef = findNodeById(parent.tree, context.templateRefId)?.node
      if (!parentRef || !isTemplateRef(parentRef)) {
        break
      }

      const nextTemplate = templates[parentRef.template_name]
      if (!nextTemplate) {
        break
      }

      const nextVirtual = buildVirtualTree(nextTemplate, parentRef)
      stackData.push({ tree: nextVirtual.tree, ownerMap: nextVirtual.ownerMap, overrides: parentRef })
    }

    return stackData
  }, [editContextStack, selectedEntry, templates])

  const activeContextIndex = contextTreeStack.length > 0 ? contextTreeStack.length - 1 : 0
  const activeContext = editContextStack[activeContextIndex]
  const activeTree = contextTreeStack[activeContextIndex]?.tree ?? null
  const activeOwnerMap = contextTreeStack[activeContextIndex]?.ownerMap ?? {}
  const activeOverrides = contextTreeStack[activeContextIndex]?.overrides
  const activeTemplateName = activeContext?.templateName ?? baseTemplateName

  const selectedLocation = useMemo(
    () => (activeTree ? findNodeById(activeTree, selectedId) : null),
    [activeTree, selectedId],
  )

  const selectedIdSafe = selectedLocation ? selectedId : (activeTree?.id ?? selectedId)

  const visibleContextStack = useMemo(
    () => editContextStack.slice(0, activeContextIndex + 1),
    [activeContextIndex, editContextStack],
  )

  const rootContext = visibleContextStack[0]

  const breadcrumbs = useMemo(
    () => visibleContextStack.map(context => context.label),
    [visibleContextStack],
  )

  const bannedTemplates = useMemo(
    () => (rootContext?.rootTemplateName ? [rootContext.rootTemplateName] : []),
    [rootContext],
  )

  const resetEditContextStack = useCallback((kind: BuilderEditContext['kind'], templateName: string, label: string) => {
    setEditContextStack([
      {
        kind,
        rootTemplateName: templateName,
        templateName,
        label,
      },
    ])
  }, [])

  const enterOverride = useCallback((nodeId: string) => {
    if (!activeTree) {
      return
    }

    const node = findNodeById(activeTree, nodeId)?.node
    if (!node || !isTemplateRef(node)) {
      return
    }
    if (!node.id) {
      return
    }

    const template = templates[node.template_name]
    if (!template) {
      return
    }

    const templateRefId = node.id
    setEditContextStack((currentStack) => {
      const rootTemplateName = currentStack[0]?.rootTemplateName ?? node.template_name
      return [
        ...currentStack,
        {
          kind: 'override',
          rootTemplateName,
          templateName: node.template_name,
          label: getTemplateRefLabel(node.template_name, templateRefId),
          templateRefId,
        },
      ]
    })
    setSelectedId(template.id ?? selectedId)
    setInspectorTarget('node')
  }, [activeTree, selectedId, setInspectorTarget, setSelectedId, templates])

  const navigateBack = useCallback(() => {
    setEditContextStack((currentStack) => {
      if (currentStack.length <= 1) {
        return currentStack
      }

      const nextStack = currentStack.slice(0, -1)
      const lastContext = currentStack[currentStack.length - 1]
      if (lastContext.templateRefId) {
        setSelectedId(lastContext.templateRefId)
      }
      return nextStack
    })
    setInspectorTarget('node')
  }, [setInspectorTarget, setSelectedId])

  return {
    editContextStack,
    setEditContextStack,
    contextTreeStack,
    activeContextIndex,
    activeContext,
    activeTree,
    activeOwnerMap,
    activeOverrides,
    activeTemplateName,
    selectedLocation,
    selectedIdSafe,
    visibleContextStack,
    breadcrumbs,
    bannedTemplates,
    resetEditContextStack,
    enterOverride,
    navigateBack,
    isTemplateContext: activeContext?.kind === 'template',
  }
}
