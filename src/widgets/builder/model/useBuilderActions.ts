import type { Dispatch, SetStateAction } from 'react'
import type { BuilderContextTreeData } from './types'
import type { BuilderComponentType, BuilderEditContext, BuilderEntry, BuilderItem, BuilderNode } from '@/entities/builder'
import { useCallback } from 'react'
import {

  appendChildNode,

  applyItemsOverride,

  applyNodeOverrides,
  applyTemplateRefOverride,
  builderComponentsByType,
  buildVirtualTree,
  createBuilderId,
  createBuilderNode,
  createBuilderTemplateRef,
  findNodeById,
  getVirtualItems,
  isBuilderNode,
  isTemplateRef,
  moveNode,
  removeNodeById,
  sanitizeOverridesForTemplate,
  setNodeBindingProps,
  toggleNodeCollapsed,
  updateItemById,
  updateNodeById,
} from '@/entities/builder'

/**
 * Параметры для управления действиями над деревом конструктора.
 */
export interface BuilderActionsParams {
  /**
   * Набор шаблонов конструктора.
   */
  templates: Record<string, BuilderNode>
  /**
   * Сеттер шаблонов.
   */
  setTemplates: Dispatch<SetStateAction<Record<string, BuilderNode>>>
  /**
   * Сеттер entries.
   */
  setEntries: Dispatch<SetStateAction<BuilderEntry[]>>
  /**
   * Текущий стек контекстов редактирования.
   */
  editContextStack: BuilderEditContext[]
  /**
   * Виртуальные деревья по контекстам.
   */
  contextTreeStack: BuilderContextTreeData[]
  /**
   * Активное дерево для редактирования.
   */
  activeTree: BuilderNode | null
  /**
   * Карта владения узлами для активного дерева.
   */
  activeOwnerMap?: Record<string, string | null>
  /**
   * Overrides активного контекста.
   */
  activeOverrides: BuilderEntry | BuilderItem | null
  /**
   * Имя активного шаблона.
   */
  activeTemplateName: string
  /**
   * Индекс активного контекста.
   */
  activeContextIndex: number
  /**
   * Признак редактирования исходного шаблона.
   */
  isTemplateContext: boolean
  /**
   * Безопасный выбранный id, гарантированно существующий в дереве.
   */
  selectedIdSafe: string
  /**
   * Безопасный индекс выбранного entry.
   */
  selectedEntryIndexSafe: number | null
  /**
   * Сеттер выбранного узла.
   */
  setSelectedId: Dispatch<SetStateAction<string>>
}

/**
 * Набор действий над деревом, включая overrides и перемещения.
 */
export function useBuilderActions({
  templates,
  setTemplates,
  setEntries,
  editContextStack,
  contextTreeStack,
  activeTree,
  activeOwnerMap,
  activeOverrides,
  activeTemplateName,
  activeContextIndex,
  isTemplateContext,
  selectedIdSafe,
  selectedEntryIndexSafe,
  setSelectedId,
}: BuilderActionsParams) {
  const setOverridesForContext = useCallback(function setOverridesForContext(
    contextIndex: number,
    nextOverrides: BuilderItem,
  ) {
    const context = editContextStack[contextIndex]
    if (!context || !isTemplateRef(nextOverrides)) {
      return
    }

    if (context.kind === 'entries') {
      setEntries((currentEntries) => {
        if (selectedEntryIndexSafe === null) {
          return currentEntries
        }

        const nextEntry: BuilderEntry = {
          ...nextOverrides,
          id: nextOverrides.id ?? createBuilderId(),
        }

        return currentEntries.map((entry, index) => (
          index === selectedEntryIndexSafe ? nextEntry : entry
        ))
      })
      return
    }

    if (context.kind === 'override') {
      const parentIndex = contextIndex - 1
      if (parentIndex < 0 || !context.templateRefId) {
        return
      }

      const parentContext = editContextStack[parentIndex]
      const parentData = contextTreeStack[parentIndex]
      if (!parentContext || !parentData) {
        return
      }

      if (parentContext.kind === 'template') {
        setTemplates((currentTemplates) => {
          const currentTree = currentTemplates[parentContext.templateName]
          if (!currentTree || !context.templateRefId) {
            return currentTemplates
          }

          return {
            ...currentTemplates,
            [parentContext.templateName]: updateItemById(currentTree, context.templateRefId, () => nextOverrides),
          }
        })
        return
      }

      const overrides = parentData.overrides
      if (!overrides || !isTemplateRef(overrides)) {
        return
      }

      const ownerMap = parentData.ownerMap ?? {}
      const nextParentOverrides = applyTemplateRefOverride(
        overrides,
        parentData.tree,
        ownerMap,
        context.templateRefId,
        () => nextOverrides,
      )
      setOverridesForContext(parentIndex, nextParentOverrides)
    }
  }, [contextTreeStack, editContextStack, selectedEntryIndexSafe, setEntries, setTemplates])

  const handleAddComponent = useCallback((type: BuilderComponentType) => {
    if (!activeTree || !activeTemplateName) {
      return
    }

    const newNode = createBuilderNode(type)
    const selected = findNodeById(activeTree, selectedIdSafe)
    const targetId = selected && isBuilderNode(selected.node) && builderComponentsByType[selected.node.type].isContainer
      ? selected.node.id
      : activeTree.id

    if (isTemplateContext) {
      setTemplates((currentTemplates) => {
        const currentTree = currentTemplates[activeTemplateName]
        if (!currentTree) {
          return currentTemplates
        }

        return {
          ...currentTemplates,
          [activeTemplateName]: appendChildNode(currentTree, targetId, newNode),
        }
      })
    }
    else if (activeOwnerMap && activeOverrides && isTemplateRef(activeOverrides)) {
      const currentItems = getVirtualItems(activeTree, targetId)
      const nextOverrides = applyItemsOverride(
        activeOverrides,
        activeTree,
        activeOwnerMap,
        targetId,
        [...currentItems, newNode],
      )
      setOverridesForContext(activeContextIndex, nextOverrides)
    }

    setSelectedId(newNode.id)
  }, [
    activeContextIndex,
    activeOverrides,
    activeOwnerMap,
    activeTemplateName,
    activeTree,
    isTemplateContext,
    selectedIdSafe,
    setOverridesForContext,
    setSelectedId,
    setTemplates,
  ])

  const handleAddTemplateRef = useCallback((templateName: string) => {
    if (!activeTree || !activeTemplateName) {
      return
    }

    const newRef = createBuilderTemplateRef(templateName)
    const selected = findNodeById(activeTree, selectedIdSafe)
    const targetId = selected && isBuilderNode(selected.node) && builderComponentsByType[selected.node.type].isContainer
      ? selected.node.id
      : activeTree.id

    if (isTemplateContext) {
      setTemplates((currentTemplates) => {
        const currentTree = currentTemplates[activeTemplateName]
        if (!currentTree) {
          return currentTemplates
        }

        return {
          ...currentTemplates,
          [activeTemplateName]: appendChildNode(currentTree, targetId, newRef),
        }
      })
    }
    else if (activeOwnerMap && activeOverrides && isTemplateRef(activeOverrides)) {
      const currentItems = getVirtualItems(activeTree, targetId)
      const nextOverrides = applyItemsOverride(
        activeOverrides,
        activeTree,
        activeOwnerMap,
        targetId,
        [...currentItems, newRef],
      )
      setOverridesForContext(activeContextIndex, nextOverrides)
    }

    setSelectedId(newRef.id ?? selectedIdSafe)
  }, [
    activeContextIndex,
    activeOverrides,
    activeOwnerMap,
    activeTemplateName,
    activeTree,
    isTemplateContext,
    selectedIdSafe,
    setOverridesForContext,
    setSelectedId,
    setTemplates,
  ])

  const handleUpdateNode = useCallback((nodeId: string, nextValues: Record<string, unknown>) => {
    if (isTemplateContext) {
      setTemplates((currentTemplates) => {
        const currentTree = currentTemplates[activeTemplateName]
        if (!currentTree) {
          return currentTemplates
        }

        return {
          ...currentTemplates,
          [activeTemplateName]: updateNodeById(currentTree, nodeId, node => ({
            ...node,
            ...nextValues,
          })),
        }
      })
      return
    }

    if (!activeTree || !activeOwnerMap || !activeOverrides || !isTemplateRef(activeOverrides)) {
      return
    }

    const nextOverrides = applyNodeOverrides(activeOverrides, activeTree, activeOwnerMap, nodeId, nextValues)
    setOverridesForContext(activeContextIndex, nextOverrides)
  }, [
    activeContextIndex,
    activeOverrides,
    activeOwnerMap,
    activeTemplateName,
    activeTree,
    isTemplateContext,
    setOverridesForContext,
    setTemplates,
  ])

  const handleUpdateTemplateRef = useCallback((nodeId: string, nextTemplateName: string) => {
    const nextTemplate = templates[nextTemplateName]
    const updateRef = (item: BuilderItem) => {
      if (!isTemplateRef(item)) {
        return item
      }

      const baseRef = {
        ...item,
        template_name: nextTemplateName,
      }

      if (!nextTemplate) {
        return {
          id: baseRef.id,
          template_name: nextTemplateName,
        }
      }

      return sanitizeOverridesForTemplate(baseRef, nextTemplate)
    }

    if (isTemplateContext) {
      setTemplates((currentTemplates) => {
        const currentTree = currentTemplates[activeTemplateName]
        if (!currentTree) {
          return currentTemplates
        }

        return {
          ...currentTemplates,
          [activeTemplateName]: updateItemById(currentTree, nodeId, updateRef),
        }
      })
      return
    }

    if (!activeTree || !activeOwnerMap || !activeOverrides || !isTemplateRef(activeOverrides)) {
      return
    }

    const nextOverrides = applyTemplateRefOverride(activeOverrides, activeTree, activeOwnerMap, nodeId, updateRef)
    setOverridesForContext(activeContextIndex, nextOverrides)
  }, [
    activeContextIndex,
    activeOverrides,
    activeOwnerMap,
    activeTemplateName,
    activeTree,
    isTemplateContext,
    setOverridesForContext,
    setTemplates,
    templates,
  ])

  const handleRemoveNode = useCallback((nodeId: string) => {
    if (!activeTree || nodeId === activeTree.id || !activeTemplateName) {
      return
    }

    if (isTemplateContext) {
      setTemplates((currentTemplates) => {
        const currentTree = currentTemplates[activeTemplateName]
        if (!currentTree) {
          return currentTemplates
        }

        const location = findNodeById(currentTree, nodeId)
        if (!location) {
          return currentTemplates
        }

        setSelectedId((prevSelectedId) => {
          if (prevSelectedId !== nodeId) {
            return prevSelectedId
          }

          return location.parent?.id ?? currentTree.id
        })

        return {
          ...currentTemplates,
          [activeTemplateName]: removeNodeById(currentTree, nodeId),
        }
      })
      return
    }

    if (!activeOwnerMap || !activeOverrides || !isTemplateRef(activeOverrides)) {
      return
    }

    const location = findNodeById(activeTree, nodeId)
    const parentId = location?.parent?.id
    if (!parentId) {
      return
    }

    const parentItems = getVirtualItems(activeTree, parentId)
    const nextItems = parentItems.filter(item => item.id !== nodeId)
    const nextOverrides = applyItemsOverride(activeOverrides, activeTree, activeOwnerMap, parentId, nextItems)

    setSelectedId(prevSelectedId => (
      prevSelectedId === nodeId ? parentId : prevSelectedId
    ))
    setOverridesForContext(activeContextIndex, nextOverrides)
  }, [
    activeContextIndex,
    activeOverrides,
    activeOwnerMap,
    activeTemplateName,
    activeTree,
    isTemplateContext,
    setOverridesForContext,
    setSelectedId,
    setTemplates,
  ])

  const handleCollapse = useCallback((nodeId: string) => {
    if (!isTemplateContext) {
      setTemplates((currentTemplates) => {
        const currentTree = currentTemplates[activeTemplateName]
        if (!currentTree) {
          return currentTemplates
        }

        return {
          ...currentTemplates,
          [activeTemplateName]: toggleNodeCollapsed(currentTree, nodeId),
        }
      })
    }

    // override-context: пишем collapsed в props override
    if (!activeTree || !activeOverrides || !isTemplateRef(activeOverrides)) {
      return
    }

    const location = findNodeById(activeTree, nodeId)
    if (!location?.node) {
      return
    }

    // collapsed может быть на любом BuilderItem, но обычно на нодах
    const currentCollapsed = Boolean((location.node as any).collapsed)
    const nextCollapsed = !currentCollapsed

    // если collapsed выключаем — лучше удалить (undefined)
    const nextOverrides = setNodeBindingProps(
      activeOverrides,
      nodeId,
      {
        collapsed: nextCollapsed ? true : undefined,
      },
    )

    setOverridesForContext(activeContextIndex, nextOverrides)
  }, [activeContextIndex, activeOverrides, activeTemplateName, activeTree, isTemplateContext, setOverridesForContext, setTemplates])

  const handleSwapNode = useCallback((fromParentId: string, fromIndex: number, toParentId: string, toIndex: number) => {
    if (isTemplateContext) {
      setTemplates((currentTemplates) => {
        const currentTree = currentTemplates[activeTemplateName]
        if (!currentTree) {
          return currentTemplates
        }

        return {
          ...currentTemplates,
          [activeTemplateName]: moveNode(currentTree, fromParentId, fromIndex, toParentId, toIndex),
        }
      })
      return
    }

    if (!activeTree || !activeOwnerMap || !activeOverrides || !isTemplateRef(activeOverrides)) {
      return
    }

    const movedTree = moveNode(activeTree, fromParentId, fromIndex, toParentId, toIndex)

    // Итоговые items после мува (включая результат валидации / индексации)
    const nextFromItems = getVirtualItems(movedTree, fromParentId)
    const nextToItems = fromParentId === toParentId ? nextFromItems : getVirtualItems(movedTree, toParentId)

    const overrides1 = applyItemsOverride(
      activeOverrides,
      activeTree,
      activeOwnerMap,
      fromParentId,
      nextFromItems,
    )

    const { tree: tree1, ownerMap: ownerMap1 } = buildVirtualTree(activeTree, overrides1)

    const overrides2 = applyItemsOverride(
      overrides1,
      tree1,
      ownerMap1,
      toParentId,
      nextToItems,
    )

    setOverridesForContext(activeContextIndex, overrides2)
  }, [
    activeContextIndex,
    activeOverrides,
    activeOwnerMap,
    activeTemplateName,
    activeTree,
    isTemplateContext,
    setOverridesForContext,
    setTemplates,
  ])

  return {
    handleAddComponent,
    handleAddTemplateRef,
    handleUpdateNode,
    handleUpdateTemplateRef,
    handleRemoveNode,
    handleCollapse,
    handleSwapNode,
  }
}
