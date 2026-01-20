import type {
  BuilderComponentType,
  BuilderEditContext,
  BuilderEntry,
  BuilderItem,
  BuilderNode,
  BuilderSerializedTree,
} from '@/entities/builder'
import { ActionsRegistry, BDUIRenderer } from '@ok/bdui-renderer'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable'

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  appendChildNode,
  applyItemsOverride,
  applyNodeOverrides,
  applyTemplateRefOverride,
  builderComponentsByType,
  buildSerializedTree,
  buildVirtualTree,
  createBuilderId,
  createBuilderNode,
  createBuilderTemplateRef,
  createDefaultTree,
  findNodeById,
  getVirtualItems,
  hydrateStateFromSerialized,
  isBuilderNode,
  isTemplateRef,
  moveNode,
  removeNodeById,
  sanitizeOverridesForTemplate,
  toggleNodeCollapsed,
  updateItemById,
  updateNodeById,
} from '@/entities/builder'
import { componentsRegistry } from '@/renderer'
import styles from './Builder.module.css'
import { EntriesPanel } from './EntriesPanel'
import { InspectorPanel } from './InspectorPanel'
import { JsonPanel } from './JsonPanel'
import { LoadDialog } from './LoadDialog'
import { PreviewPanel } from './PreviewPanel'
import { TemplatesPanel } from './TemplatesPanel'
import { TreeExplorer } from './TreeExplorer'

/**
 * Главный виджет конструктора BDUI-интерфейсов.
 */
function Builder() {
  const initialRoot = useMemo(() => createDefaultTree(), [])
  const [templates, setTemplates] = useState<Record<string, BuilderNode>>(() => ({
    root: initialRoot,
  }))
  const [selectedTemplate, setSelectedTemplate] = useState('root')
  const [selectedId, setSelectedId] = useState<string>(initialRoot.id)
  const [entries, setEntries] = useState<BuilderEntry[]>(() => ([
    { id: createBuilderId(), template_name: 'root' },
  ]))
  const [selectedEntryIndex, setSelectedEntryIndex] = useState<number | null>(0)
  const [mode, setMode] = useState<'template' | 'entry'>('template')
  const [inspectorTarget, setInspectorTarget] = useState<'node' | 'entry'>('node')
  const [editContextStack, setEditContextStack] = useState<BuilderEditContext[]>(() => ([
    {
      kind: 'template',
      rootTemplateName: 'root',
      templateName: 'root',
      label: 'root',
    },
  ]))
  const [isLoadOpen, setIsLoadOpen] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [copyError, setCopyError] = useState('')

  const actionsRegistry = useMemo(() => new ActionsRegistry(), [])
  const serializedTree = useMemo(() => buildSerializedTree(templates, entries), [templates, entries])

  const selectedEntryIndexSafe = selectedEntryIndex !== null
    && selectedEntryIndex >= 0
    && selectedEntryIndex < entries.length
    ? selectedEntryIndex
    : (mode === 'entry' && entries.length > 0 ? 0 : null)
  const selectedEntry = selectedEntryIndexSafe !== null
    ? entries[selectedEntryIndexSafe]
    : null
  const selectedEntryId = selectedEntry?.id

  const fallbackTemplateName = Object.keys(templates)[0] ?? ''
  const baseTemplateName = mode === 'entry'
    ? (
        selectedEntry?.template_name && templates[selectedEntry.template_name]
          ? selectedEntry.template_name
          : fallbackTemplateName
      )
    : (templates[selectedTemplate] ? selectedTemplate : fallbackTemplateName)

  const contextTreeStack = useMemo(() => {
    if (editContextStack.length === 0) {
      return []
    }

    const stackData: Array<{
      tree: BuilderNode
      ownerMap: Record<string, string | null> | null
      overrides: BuilderEntry | BuilderItem | null
    }> = []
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
  const activeOwnerMap = contextTreeStack[activeContextIndex]?.ownerMap
  const activeOverrides = contextTreeStack[activeContextIndex]?.overrides
  const activeTemplateName = activeContext?.templateName ?? baseTemplateName
  const selectedLocation = activeTree ? findNodeById(activeTree, selectedId) : null
  const selectedIdSafe = selectedLocation ? selectedId : (activeTree?.id ?? selectedId)

  const previewEntries = useMemo<BuilderEntry[]>(() => {
    if (mode === 'entry') {
      return serializedTree.entries
    }

    if (!activeTemplateName) {
      return []
    }

    return [{ id: `preview-${activeTemplateName}`, template_name: activeTemplateName }]
  }, [activeTemplateName, mode, serializedTree.entries])

  const rendererProps = useMemo(() => {
    return {
      componentsRegistry,
      actionsRegistry,
      templates: serializedTree.templates,
      entries: previewEntries,
      variables: serializedTree.variables,
    }
  }, [actionsRegistry, previewEntries, serializedTree])

  if (!activeTree) {
    return null
  }

  const visibleContextStack = editContextStack.slice(0, activeContextIndex + 1)
  const rootContext = visibleContextStack[0]
  const breadcrumbs = visibleContextStack.map(context => context.label)
  const bannedTemplates = rootContext?.rootTemplateName ? [rootContext.rootTemplateName] : []
  const allowStructureEditing = true

  /**
   * Формирует читаемую подпись TemplateRef для хлебных крошек.
   */
  const getTemplateRefLabel = (templateName: string, templateRefId: string) => {
    const suffix = templateRefId.slice(-4)
    return `${templateName}#${suffix}`
  }

  /**
   * Сбрасывает стек контекстов до базового уровня.
   */
  const resetEditContextStack = (kind: 'entries' | 'template', templateName: string, label: string) => {
    setEditContextStack([{
      kind,
      rootTemplateName: templateName,
      templateName,
      label,
    }])
  }

  /**
   * Обновляет TemplateRef в указанном контексте (template, entries или override).
   */
  function updateTemplateRefInContext(
    contextIndex: number,
    templateRefId: string,
    updater: (item: BuilderItem) => BuilderItem,
  ) {
    const context = editContextStack[contextIndex]
    const contextData = contextTreeStack[contextIndex]
    if (!context || !contextData) {
      return
    }

    if (context.kind === 'template') {
      setTemplates((currentTemplates) => {
        const currentTree = currentTemplates[context.templateName]
        if (!currentTree) {
          return currentTemplates
        }

        return {
          ...currentTemplates,
          [context.templateName]: updateItemById(currentTree, templateRefId, updater),
        }
      })
      return
    }

    const overrides = contextData.overrides
    if (!overrides || !isTemplateRef(overrides)) {
      return
    }

    const ownerMap = contextData.ownerMap ?? {}
    const nextOverrides = applyTemplateRefOverride(overrides, contextData.tree, ownerMap, templateRefId, updater)
    setOverridesForContext(contextIndex, nextOverrides)
  }

  /**
   * Обновляет overrides текущего контекста, поднимаясь по цепочке вверх.
   */
  function setOverridesForContext(contextIndex: number, nextOverrides: BuilderItem) {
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

      updateTemplateRefInContext(parentIndex, context.templateRefId, () => nextOverrides)
    }
  }

  const isTemplateContext = activeContext?.kind === 'template'

  /**
   * Создает новый элемент и добавляет его в выбранный контейнер.
   */
  const handleAddComponent = (type: BuilderComponentType) => {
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
  }

  /**
   * Добавляет TemplateRef в дерево.
   */
  const handleAddTemplateRef = (templateName: string) => {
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

    setSelectedId(newRef.id ?? selectedId)
  }

  /**
   * Обновляет свойства выбранного узла.
   */
  const handleUpdateNode = (nodeId: string, nextValues: Record<string, unknown>) => {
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
  }

  /**
   * Обновляет TemplateRef (смена template_name и чистка overrides).
   */
  const handleUpdateTemplateRef = (nodeId: string, nextTemplateName: string) => {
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
  }

  /**
   * Удаляет узел по id.
   */
  const handleRemoveNode = (nodeId: string) => {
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
  }

  /**
   * Переключает сворачивание узла в дереве.
   */
  const handleCollapse = (nodeId: string) => {
    if (!isTemplateContext) {
      return
    }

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

  /**
   * Перемещает узлы между контейнерами или внутри одного контейнера.
   */
  const handleSwapNode = (fromParentId: string, fromIndex: number, toParentId: string, toIndex: number) => {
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

    const fromItems = getVirtualItems(activeTree, fromParentId)
    const toItems = fromParentId === toParentId ? fromItems : getVirtualItems(activeTree, toParentId)
    const movedItem = fromItems[fromIndex]
    if (!movedItem) {
      return
    }

    if (fromParentId === toParentId) {
      const itemsCopy = [...fromItems]
      const [moved] = itemsCopy.splice(fromIndex, 1)
      if (!moved) {
        return
      }
      const nextIndex = Math.min(Math.max(toIndex, 0), itemsCopy.length)
      itemsCopy.splice(nextIndex, 0, moved)
      const nextOverrides = applyItemsOverride(activeOverrides, activeTree, activeOwnerMap, fromParentId, itemsCopy)
      setOverridesForContext(activeContextIndex, nextOverrides)
      return
    }

    const fromCopy = [...fromItems]
    fromCopy.splice(fromIndex, 1)
    const toCopy = [...toItems]
    const nextIndex = Math.min(Math.max(toIndex, 0), toCopy.length)
    toCopy.splice(nextIndex, 0, movedItem)

    const withFrom = applyItemsOverride(activeOverrides, activeTree, activeOwnerMap, fromParentId, fromCopy)
    const withTo = applyItemsOverride(withFrom, activeTree, activeOwnerMap, toParentId, toCopy)
    setOverridesForContext(activeContextIndex, withTo)
  }

  /**
   * Переходит в режим редактирования overrides выбранного TemplateRef.
   */
  const handleEnterOverride = (nodeId: string) => {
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
  }

  /**
   * Возвращает на уровень выше из override-редактора.
   */
  const handleNavigateBack = () => {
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
  }

  /**
   * Создает уникальное имя для нового шаблона.
   */
  const getNextTemplateName = (preferredName: string) => {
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
  const createEntry = (templateName: string): BuilderEntry => ({
    id: createBuilderId(),
    template_name: templateName,
  })

  /**
   * Выбирает активный шаблон для редактирования.
   */
  const handleSelectTemplate = (templateName: string) => {
    setSelectedTemplate(templateName)
    setSelectedId(templates[templateName]?.id ?? selectedId)
    setMode('template')
    setInspectorTarget('node')
    resetEditContextStack('template', templateName, templateName)
  }

  /**
   * Создает новый шаблон.
   */
  const handleCreateTemplate = (templateName: string) => {
    const name = getNextTemplateName(templateName)
    const newTemplate = createDefaultTree()
    setTemplates(currentTemplates => ({
      ...currentTemplates,
      [name]: newTemplate,
    }))
    setSelectedTemplate(name)
    setSelectedId(newTemplate.id)
    setMode('template')
    setInspectorTarget('node')
    resetEditContextStack('template', name, name)
  }

  /**
   * Удаляет шаблон и связанные entries.
   */
  const handleRemoveTemplate = (templateName: string) => {
    if (!templates[templateName] || Object.keys(templates).length <= 1) {
      return
    }

    const remainingTemplates = Object.keys(templates).filter(name => name !== templateName)
    const nextTemplate = remainingTemplates[0]

    setTemplates((currentTemplates) => {
      const nextTemplates = { ...currentTemplates }
      delete nextTemplates[templateName]
      return nextTemplates
    })

    setEntries((currentEntries) => {
      const nextEntries = currentEntries.filter(entry => entry.template_name !== templateName)
      const entryIndex = selectedEntryId
        ? nextEntries.findIndex(entry => entry.id === selectedEntryId)
        : -1
      const nextIndex = entryIndex >= 0 ? entryIndex : (nextEntries.length > 0 ? 0 : null)
      setSelectedEntryIndex(nextIndex)
      return nextEntries
    })

    if (nextTemplate) {
      setSelectedTemplate(nextTemplate)
      setSelectedId(templates[nextTemplate]?.id ?? selectedId)
      resetEditContextStack('template', nextTemplate, nextTemplate)
    }
  }

  /**
   * Добавляет entry для текущего шаблона.
   */
  const handleAddEntry = () => {
    const templateName = activeTemplateName || selectedTemplate || fallbackTemplateName
    if (!templateName) {
      return
    }

    setEntries((currentEntries) => {
      const nextEntries = [...currentEntries, createEntry(templateName)]
      setSelectedEntryIndex(nextEntries.length - 1)
      return nextEntries
    })
    if (mode === 'entry') {
      resetEditContextStack('entries', templateName, `Entry ${entries.length + 1}`)
      setInspectorTarget('node')
    }
  }

  /**
   * Удаляет entry по индексу и корректирует выбор.
   */
  const handleRemoveEntry = (entryIndex: number) => {
    setEntries((currentEntries) => {
      const nextEntries = currentEntries.filter((_, index) => index !== entryIndex)
      const nextIndex = nextEntries.length > 0
        ? Math.min(entryIndex, nextEntries.length - 1)
        : null
      setSelectedEntryIndex(nextIndex)
      if (mode === 'entry' && nextIndex !== null) {
        const nextEntry = nextEntries[nextIndex]
        if (nextEntry?.template_name) {
          resetEditContextStack('entries', nextEntry.template_name, `Entry ${nextIndex + 1}`)
        }
      }
      return nextEntries
    })
  }

  /**
   * Выбирает entry и переключает инспектор в режим entry.
   */
  const handleSelectEntry = (entryIndex: number) => {
    setSelectedEntryIndex(entryIndex)
    setMode('entry')
    setInspectorTarget('entry')
    const entry = entries[entryIndex]
    if (entry?.template_name) {
      resetEditContextStack('entries', entry.template_name, `Entry ${entryIndex + 1}`)
    }
  }

  /**
   * Обновляет порядок entries.
   */
  const handleReorderEntries = (nextEntries: BuilderEntry[]) => {
    setEntries(nextEntries)
    if (!selectedEntryId) {
      return
    }

    const nextIndex = nextEntries.findIndex(entry => entry.id === selectedEntryId)
    if (nextIndex >= 0) {
      setSelectedEntryIndex(nextIndex)
    }
  }

  /**
   * Обновляет entry по индексу.
   */
  const handleUpdateEntry = (entryIndex: number, nextEntry: BuilderEntry) => {
    const template = templates[nextEntry.template_name]
    const sanitized = template
      ? sanitizeOverridesForTemplate(nextEntry, template)
      : { id: nextEntry.id, template_name: nextEntry.template_name }
    const normalizedEntry: BuilderEntry = {
      ...sanitized,
      id: sanitized.id ?? nextEntry.id ?? createBuilderId(),
    }

    setEntries(currentEntries => currentEntries.map((entry, index) => (
      index === entryIndex ? normalizedEntry : entry
    )))

    if (mode === 'entry' && entryIndex === selectedEntryIndexSafe && template) {
      resetEditContextStack('entries', nextEntry.template_name, `Entry ${entryIndex + 1}`)
      setInspectorTarget('node')
    }
  }

  /**
   * Копирует JSON-структуру в буфер обмена.
   */
  const handleCopyTree = async () => {
    const json = JSON.stringify(serializedTree, null, 2)
    setCopyError('')
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(json)
        return
      }

      const textarea = document.createElement('textarea')
      textarea.value = json
      textarea.setAttribute('readonly', 'true')
      textarea.style.position = 'absolute'
      textarea.style.left = '-9999px'
      document.body.appendChild(textarea)
      textarea.select()
      const isCopied = document.execCommand('copy')
      textarea.remove()
      if (!isCopied) {
        throw new Error('Copy command failed')
      }
    }
    catch {
      console.error('Не удалось скопировать JSON в буфер обмена')
      setCopyError('Не удалось скопировать JSON. Проверьте разрешения браузера.')
    }
  }

  /**
   * Загружает JSON-структуру из модального окна.
   */
  const handleLoadTree = (rawJson: string) => {
    setLoadError('')

    try {
      const parsed = JSON.parse(rawJson) as BuilderSerializedTree
      const hydrated = hydrateStateFromSerialized(parsed, createBuilderId)

      if (!hydrated) {
        setLoadError('Не удалось найти шаблоны в загруженном JSON.')
        return
      }

      const templateNames = Object.keys(hydrated.templates)
      const nextTemplate = templateNames[0]
      if (!nextTemplate) {
        setLoadError('Не удалось выбрать активный шаблон из загруженного JSON.')
        return
      }

      const entryIndex = hydrated.entries.findIndex(entry => entry.template_name === nextTemplate)
      const nextEntryIndex = entryIndex >= 0
        ? entryIndex
        : (hydrated.entries.length > 0 ? 0 : null)

      const nextEntries = hydrated.entries.map(entry => ({
        ...entry,
        id: entry.id ?? createBuilderId(),
      }))

      setTemplates(hydrated.templates)
      setEntries(nextEntries)
      setSelectedTemplate(nextTemplate)
      setSelectedEntryIndex(nextEntryIndex)
      setMode('template')
      setInspectorTarget('node')
      resetEditContextStack('template', nextTemplate, nextTemplate)
      const rootId = hydrated.templates[nextTemplate].id
      if (!rootId) {
        setLoadError('Не удалось определить id корня для активного шаблона.')
        return
      }
      setSelectedId(rootId)
      setIsLoadOpen(false)
    }
    catch {
      setLoadError('JSON имеет неверный формат. Проверьте структуру и повторите попытку.')
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>BDUI Constructor</h1>
          <p className={styles.subtitle}>Соберите интерфейс из блоков registry и экспортируйте JSON.</p>
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="secondary">JSON-дерево</Button>
          </SheetTrigger>
          <SheetContent side="right" className={styles.jsonSheet}>
            <SheetHeader>
              <SheetTitle>JSON-дерево</SheetTitle>
              <SheetDescription>Просматривайте, копируйте или загружайте структуру.</SheetDescription>
            </SheetHeader>
            <JsonPanel
              serializedTree={serializedTree}
              onCopy={handleCopyTree}
              onOpenLoad={() => setIsLoadOpen(true)}
              copyError={copyError}
            />
          </SheetContent>
        </Sheet>
      </header>

      <div className={styles.layout}>
        <ResizablePanelGroup orientation="horizontal" className={styles.mainPanels}>
          <ResizablePanel defaultSize={20} minSize={18}>
            <aside className={styles.leftColumn}>
              <Tabs
                value={mode}
                onValueChange={(value) => {
                  if (value === 'template' || value === 'entry') {
                    setMode(value)
                    if (value === 'template') {
                      setInspectorTarget('node')
                      const nextTemplate = templates[selectedTemplate] ? selectedTemplate : baseTemplateName
                      if (nextTemplate) {
                        resetEditContextStack('template', nextTemplate, nextTemplate)
                      }
                    }
                    else {
                      const entryIndex = selectedEntryIndexSafe ?? 0
                      const entry = entries[entryIndex]
                      if (entry?.template_name) {
                        resetEditContextStack('entries', entry.template_name, `Entry ${entryIndex + 1}`)
                      }
                    }
                  }
                }}
                className={styles.leftTabs}
              >
                <TabsList className={styles.tabsList}>
                  <TabsTrigger value="template">Шаблоны</TabsTrigger>
                  <TabsTrigger value="entry">Entries</TabsTrigger>
                </TabsList>
                <TabsContent value="template" className={styles.tabContent}>
                  <div className={styles.entriesLayout}>
                    <TemplatesPanel
                      templates={Object.keys(templates)}
                      selectedTemplate={selectedTemplate}
                      onSelectTemplate={handleSelectTemplate}
                      onCreateTemplate={handleCreateTemplate}
                      onRemoveTemplate={handleRemoveTemplate}
                    />
                    <TreeExplorer
                      root={activeTree}
                      selectedId={selectedIdSafe}
                      onSelect={(nodeId) => {
                        setSelectedId(nodeId)
                        setInspectorTarget('node')
                      }}
                      onSwap={handleSwapNode}
                      onRemove={handleRemoveNode}
                      onCollapse={handleCollapse}
                      onAdd={handleAddComponent}
                      onAddTemplateRef={handleAddTemplateRef}
                      templates={Object.keys(templates)}
                      bannedTemplates={bannedTemplates}
                      activeTemplateName={activeTemplateName}
                      mode="template"
                      allowStructureEditing={allowStructureEditing}
                      breadcrumbs={breadcrumbs}
                      onNavigateBack={visibleContextStack.length > 1 ? handleNavigateBack : undefined}
                      onEditTemplateRef={handleEnterOverride}
                    />
                  </div>
                </TabsContent>
                <TabsContent value="entry" className={styles.tabContent}>
                  <div className={styles.entriesLayout}>
                    <EntriesPanel
                      entries={entries}
                      selectedEntryIndex={selectedEntryIndex}
                      onSelectEntry={handleSelectEntry}
                      onAddEntry={handleAddEntry}
                      onRemoveEntry={handleRemoveEntry}
                      onReorderEntries={handleReorderEntries}
                    />
                    <TreeExplorer
                      root={activeTree}
                      selectedId={selectedIdSafe}
                      onSelect={(nodeId) => {
                        setSelectedId(nodeId)
                        setInspectorTarget('node')
                      }}
                      onSwap={handleSwapNode}
                      onRemove={handleRemoveNode}
                      onCollapse={handleCollapse}
                      onAdd={handleAddComponent}
                      onAddTemplateRef={handleAddTemplateRef}
                      templates={Object.keys(templates)}
                      bannedTemplates={bannedTemplates}
                      activeTemplateName={activeTemplateName}
                      mode="entry"
                      allowStructureEditing={allowStructureEditing}
                      breadcrumbs={breadcrumbs}
                      onNavigateBack={visibleContextStack.length > 1 ? handleNavigateBack : undefined}
                      onEditTemplateRef={handleEnterOverride}
                    />
                  </div>
                </TabsContent>
              </Tabs>
            </aside>
          </ResizablePanel>
          <ResizableHandle withHandle className={styles.resizeHandle} />
          <ResizablePanel defaultSize={40} className={styles.resizablePanel}>
            <PreviewPanel>
              <BDUIRenderer key={JSON.stringify(rendererProps)} {...rendererProps} />
            </PreviewPanel>
          </ResizablePanel>
          <ResizableHandle withHandle className={styles.resizeHandle} />
          <ResizablePanel defaultSize={20} minSize={18}>
            <aside className={styles.rightColumn}>
              <InspectorPanel
                root={activeTree}
                selectedId={selectedIdSafe}
                onUpdate={handleUpdateNode}
                entry={selectedEntry}
                entryIndex={selectedEntryIndexSafe}
                onUpdateEntry={handleUpdateEntry}
                templates={Object.keys(templates)}
                bannedTemplates={bannedTemplates}
                mode={mode}
                target={inspectorTarget}
                onUpdateTemplateRef={handleUpdateTemplateRef}
              />
            </aside>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      <LoadDialog
        open={isLoadOpen}
        onOpenChange={setIsLoadOpen}
        onLoad={handleLoadTree}
        errorMessage={loadError}
      />
    </div>
  )
}

export default Builder
