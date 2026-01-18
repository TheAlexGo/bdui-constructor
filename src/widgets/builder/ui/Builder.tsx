import type { BduiComponentProps } from '@ok/bdui-renderer'
import type { BuilderComponentType, BuilderEntry, BuilderNode, BuilderSerializedTree } from '@/entities/builder'

import { ActionsRegistry, BDUIRenderer } from '@ok/bdui-renderer'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  appendChildNode,
  builderComponentsByType,
  buildSerializedTree,
  createBuilderId,
  createBuilderNode,
  createDefaultTree,
  findNodeById,
  hydrateStateFromSerialized,
  moveNode,
  removeNodeById,
  toggleNodeCollapsed,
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
  const [showTemplateSubtree, setShowTemplateSubtree] = useState(false)
  const [templateNodeSelection, setTemplateNodeSelection] = useState<{ hostId: string, selectedId: string } | null>(null)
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
  const entryTemplateName = selectedEntry?.template_name
  const activeTemplateName = mode === 'entry'
    ? (
        entryTemplateName && templates[entryTemplateName]
          ? entryTemplateName
          : (templates[selectedTemplate] ? selectedTemplate : fallbackTemplateName)
      )
    : (templates[selectedTemplate] ? selectedTemplate : fallbackTemplateName)
  const activeTree = activeTemplateName ? templates[activeTemplateName] : null
  const selectedLocation = activeTree ? findNodeById(activeTree, selectedId) : null
  const selectedIdSafe = selectedLocation ? selectedId : (activeTree?.id ?? selectedId)
  const selectedNode = selectedLocation?.node
  const selectedTemplateNode = selectedNode?.type === 'template' ? selectedNode : null
  const selectedTemplateNodeName = typeof selectedTemplateNode?.template_name === 'string'
    ? selectedTemplateNode.template_name
    : ''
  const selectedTemplateTree = selectedTemplateNodeName && templates[selectedTemplateNodeName]
    ? templates[selectedTemplateNodeName]
    : null
  const [templateSubtreeCollapsed, setTemplateSubtreeCollapsed] = useState<Record<string, boolean>>({})
  const isTemplateSubtreeVisible = showTemplateSubtree && Boolean(selectedTemplateNode && selectedTemplateTree)
  const templateNodeOverrides = useMemo(() => {
    if (!selectedTemplateNode) {
      return {}
    }

    const baseOverrides = Object.fromEntries(
      Object.entries(selectedTemplateNode).filter(([key]) => !['id', 'type', 'items', 'collapsed', 'template_name'].includes(key)),
    )

    if (mode === 'entry') {
      const entryValue = selectedEntry && selectedTemplateNode.id in selectedEntry
        ? selectedEntry[selectedTemplateNode.id]
        : null
      if (!entryValue || typeof entryValue !== 'object' || Array.isArray(entryValue)) {
        return baseOverrides
      }

      return {
        ...baseOverrides,
        ...(entryValue as Record<string, unknown>),
      }
    }

    return baseOverrides
  }, [mode, selectedEntry, selectedTemplateNode])
  const templateSubtreeRoot = useMemo(() => {
    if (!isTemplateSubtreeVisible || !selectedTemplateTree) {
      return null
    }

    const applyOverrides = (node: BuilderNode, overrides: Record<string, unknown>): BuilderNode => {
      const overrideValue = overrides[node.id]
      const override = overrideValue && typeof overrideValue === 'object' && !Array.isArray(overrideValue)
        ? overrideValue as Record<string, unknown>
        : null
      const { items: overrideItems, id: _id, type: _type, ...overrideProps } = override ?? {}
      const baseItems = Array.isArray(overrideItems) ? overrideItems as BuilderNode[] : node.items
      const nextItems = Array.isArray(baseItems)
        ? baseItems.map(child => applyOverrides(child, overrides))
        : undefined

      return {
        ...node,
        ...overrideProps,
        ...(Array.isArray(baseItems) ? { items: nextItems } : {}),
      }
    }

    const applyCollapsed = (node: BuilderNode): BuilderNode => {
      const collapsedOverride = templateSubtreeCollapsed[node.id]
      const nextItems = node.items?.map(child => applyCollapsed(child))
      return {
        ...node,
        ...(collapsedOverride === undefined ? {} : { collapsed: collapsedOverride }),
        ...(nextItems ? { items: nextItems } : {}),
      }
    }

    const nextRoot = Object.keys(templateNodeOverrides).length > 0
      ? applyOverrides(selectedTemplateTree, templateNodeOverrides)
      : selectedTemplateTree

    return Object.keys(templateSubtreeCollapsed).length > 0
      ? applyCollapsed(nextRoot)
      : nextRoot
  }, [isTemplateSubtreeVisible, selectedTemplateTree, templateNodeOverrides, templateSubtreeCollapsed])
  const templateSubtreeSelectedId = useMemo(() => {
    if (!templateSubtreeRoot || !selectedTemplateNode) {
      return null
    }

    if (!templateNodeSelection || templateNodeSelection.hostId !== selectedTemplateNode.id) {
      return templateSubtreeRoot.id
    }

    const isValidSelection = Boolean(findNodeById(templateSubtreeRoot, templateNodeSelection.selectedId))
    return isValidSelection ? templateNodeSelection.selectedId : templateSubtreeRoot.id
  }, [selectedTemplateNode, templateNodeSelection, templateSubtreeRoot])
  const templateNodeEntry = templateSubtreeRoot && selectedTemplateNode
    ? templateNodeOverrides
    : null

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
    } as BduiComponentProps
  }, [actionsRegistry, previewEntries, serializedTree])

  if (!activeTree) {
    return null
  }

  /**
   * Обновляет overrides для переиспользуемого шаблона.
   */
  const updateTemplateNodeOverrides = (updater: (current: Record<string, unknown>) => Record<string, unknown>) => {
    if (!selectedTemplateNode) {
      return
    }

    if (mode === 'entry') {
      if (selectedEntryIndexSafe === null) {
        return
      }

      setEntries(currentEntries => currentEntries.map((entry, index) => {
        if (index !== selectedEntryIndexSafe) {
          return entry
        }

        const currentValue = entry[selectedTemplateNode.id]
        const safeValue = currentValue && typeof currentValue === 'object' && !Array.isArray(currentValue)
          ? currentValue as Record<string, unknown>
          : {}

        return {
          ...entry,
          [selectedTemplateNode.id]: updater(safeValue),
        }
      }))
      return
    }

    setTemplates((currentTemplates) => {
      const currentTree = currentTemplates[activeTemplateName]
      if (!currentTree) {
        return currentTemplates
      }

      return {
        ...currentTemplates,
        [activeTemplateName]: updateNodeById(currentTree, selectedTemplateNode.id, (node) => {
          const currentOverrides = Object.fromEntries(
            Object.entries(node).filter(([key]) => !['id', 'type', 'items', 'collapsed', 'template_name'].includes(key)),
          )
          return {
            ...node,
            ...updater(currentOverrides),
          }
        }),
      }
    })
  }

  /**
   * Сохраняет items для контейнеров выбранного шаблона.
   */
  const updateTemplateInstanceItems = (nextRoot: BuilderNode, containerIds: string[]) => {
    updateTemplateNodeOverrides((currentOverrides) => {
      const nextOverrides = { ...currentOverrides }

      for (const containerId of containerIds) {
        const container = findNodeById(nextRoot, containerId)?.node
        if (!container || !builderComponentsByType[container.type]?.isContainer) {
          continue
        }

        const baseNode = selectedTemplateTree ? findNodeById(selectedTemplateTree, containerId)?.node : null
        const currentOverride = nextOverrides[containerId]
        const safeOverride = currentOverride && typeof currentOverride === 'object' && !Array.isArray(currentOverride)
          ? currentOverride as Record<string, unknown>
          : {}

        nextOverrides[containerId] = {
          ...safeOverride,
          ...(baseNode?.id ? { id: baseNode.id } : {}),
          ...(baseNode?.type ? { type: baseNode.type } : {}),
          items: container.items ?? [],
        }
      }

      return nextOverrides
    })
  }

  /**
   * Создает новый элемент и добавляет его в выбранный контейнер.
   */
  const handleAddComponent = (type: BuilderComponentType) => {
    if (!activeTree || !activeTemplateName) {
      return
    }

    const newNode = createBuilderNode(type)

    setTemplates((currentTemplates) => {
      const currentTree = currentTemplates[activeTemplateName]
      if (!currentTree) {
        return currentTemplates
      }

      const selected = findNodeById(currentTree, selectedIdSafe)
      const targetId = selected && builderComponentsByType[selected.node.type].isContainer
        ? selected.node.id
        : currentTree.id

      return {
        ...currentTemplates,
        [activeTemplateName]: appendChildNode(currentTree, targetId, newNode),
      }
    })

    setSelectedId(newNode.id)
  }

  /**
   * Добавляет новый элемент в instance-items переиспользуемого шаблона.
   */
  const handleAddTemplateInstanceComponent = (type: BuilderComponentType) => {
    if (!templateSubtreeRoot || !selectedTemplateNode) {
      return
    }

    const baseRoot = templateSubtreeRoot

    const newNode = createBuilderNode(type)
    const selectedLocation = templateSubtreeSelectedId
      ? findNodeById(baseRoot, templateSubtreeSelectedId)
      : null
    const targetId = selectedLocation && builderComponentsByType[selectedLocation.node.type].isContainer
      ? selectedLocation.node.id
      : (selectedLocation?.parent?.id ?? baseRoot.id)

    const nextRoot = appendChildNode(baseRoot, targetId, newNode)
    updateTemplateInstanceItems(nextRoot, [targetId])
    setTemplateNodeSelection({
      hostId: selectedTemplateNode.id,
      selectedId: newNode.id,
    })
  }

  /**
   * Добавляет новый элемент в дерево выбранного подшаблона.
   */
  const handleAddTemplateSubtreeComponent = (type: BuilderComponentType) => {
    if (!selectedTemplateNodeName || !selectedTemplateNode) {
      return
    }

    const newNode = createBuilderNode(type)

    setTemplates((currentTemplates) => {
      const currentTree = currentTemplates[selectedTemplateNodeName]
      if (!currentTree) {
        return currentTemplates
      }

      const selectedLocation = templateSubtreeSelectedId
        ? findNodeById(currentTree, templateSubtreeSelectedId)
        : null
      const targetId = selectedLocation && builderComponentsByType[selectedLocation.node.type].isContainer
        ? selectedLocation.node.id
        : (selectedLocation?.parent?.id ?? currentTree.id)

      return {
        ...currentTemplates,
        [selectedTemplateNodeName]: appendChildNode(currentTree, targetId, newNode),
      }
    })

    setTemplateNodeSelection({
      hostId: selectedTemplateNode.id,
      selectedId: newNode.id,
    })
  }

  /**
   * Обновляет свойства выбранного узла.
   */
  const handleUpdateNode = (nodeId: string, nextValues: Record<string, unknown>) => {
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
  }

  /**
   * Обновляет свойства узла внутри выбранного подшаблона.
   */
  const handleUpdateTemplateSubtreeNode = (nodeId: string, nextValues: Record<string, unknown>) => {
    if (!selectedTemplateNodeName) {
      return
    }

    setTemplates((currentTemplates) => {
      const currentTree = currentTemplates[selectedTemplateNodeName]
      if (!currentTree) {
        return currentTemplates
      }

      return {
        ...currentTemplates,
        [selectedTemplateNodeName]: updateNodeById(currentTree, nodeId, (node) => {
          return {
            ...node,
            ...nextValues,
          }
        }),
      }
    })
  }

  /**
   * Обновляет свойства узла в instance-items шаблона (entry режим).
   */
  const handleUpdateTemplateInstanceNode = (nodeId: string, nextValues: Record<string, unknown>) => {
    if (!templateSubtreeRoot || !selectedTemplateNode) {
      return
    }

    const location = findNodeById(templateSubtreeRoot, nodeId)
    if (!location) {
      return
    }

    const nextRoot = updateNodeById(templateSubtreeRoot, nodeId, node => ({
      ...node,
      ...nextValues,
    }))
    const parentId = location.parent?.id ?? templateSubtreeRoot.id
    updateTemplateInstanceItems(nextRoot, [parentId])

    updateTemplateNodeOverrides((currentOverrides) => {
      if (!(nodeId in currentOverrides)) {
        return currentOverrides
      }

      const nextOverrides = { ...currentOverrides }
      delete nextOverrides[nodeId]
      return nextOverrides
    })
  }

  /**
   * Обновляет значения узла-шаблона (настройки вложенных узлов).
   */
  const handleUpdateTemplateNodeEntry = (nodeId: string, nextEntry: BuilderEntry) => {
    setTemplates((currentTemplates) => {
      const currentTree = currentTemplates[activeTemplateName]
      if (!currentTree) {
        return currentTemplates
      }

      const { id: _entryId, ...entryValues } = nextEntry

      return {
        ...currentTemplates,
        [activeTemplateName]: updateNodeById(currentTree, nodeId, node => ({
          ...node,
          ...entryValues,
        })),
      }
    })
  }

  /**
   * Обновляет значения вложенного шаблона внутри entry.
   */
  const handleUpdateTemplateNodeEntryInEntry = (
    entryIndex: number | null,
    nodeId: string,
    nextEntry: BuilderEntry,
  ) => {
    if (entryIndex === null) {
      return
    }

    setEntries(currentEntries => currentEntries.map((entry, index) => {
      if (index !== entryIndex) {
        return entry
      }

      const { id: _entryId, ...entryValues } = nextEntry
      const nextNestedEntry = entryValues as Record<string, unknown>

      return {
        ...entry,
        [nodeId]: nextNestedEntry,
      }
    }))
  }

  /**
   * Удаляет узел из instance-items переиспользуемого шаблона.
   */
  const handleRemoveTemplateInstanceNode = (nodeId: string) => {
    if (!templateSubtreeRoot || !selectedTemplateNode) {
      return
    }

    const baseRoot = templateSubtreeRoot
    if (nodeId === baseRoot.id) {
      return
    }

    const location = findNodeById(baseRoot, nodeId)
    if (!location) {
      return
    }

    if (templateSubtreeSelectedId === nodeId) {
      setTemplateNodeSelection({
        hostId: selectedTemplateNode.id,
        selectedId: location.parent?.id ?? baseRoot.id,
      })
    }

    const nextRoot = removeNodeById(baseRoot, nodeId)
    const parentId = location.parent?.id ?? baseRoot.id
    updateTemplateInstanceItems(nextRoot, [parentId])
  }

  /**
   * Удаляет узел из дерева выбранного подшаблона.
   */
  const handleRemoveTemplateSubtreeNode = (nodeId: string) => {
    if (!selectedTemplateNodeName || !selectedTemplateNode) {
      return
    }

    setTemplates((currentTemplates) => {
      const currentTree = currentTemplates[selectedTemplateNodeName]
      if (!currentTree || nodeId === currentTree.id) {
        return currentTemplates
      }

      const location = findNodeById(currentTree, nodeId)
      if (!location) {
        return currentTemplates
      }

      if (templateSubtreeSelectedId === nodeId) {
        setTemplateNodeSelection({
          hostId: selectedTemplateNode.id,
          selectedId: location.parent?.id ?? currentTree.id,
        })
      }

      return {
        ...currentTemplates,
        [selectedTemplateNodeName]: removeNodeById(currentTree, nodeId),
      }
    })
  }

  /**
   * Удаляет узел по id.
   */
  const handleRemoveNode = (nodeId: string) => {
    if (!activeTree || nodeId === activeTree.id || !activeTemplateName) {
      return
    }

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
  }

  /**
   * Переключает сворачивание узла в instance-items шаблона.
   */
  const handleCollapseTemplateInstanceNode = (nodeId: string) => {
    const currentCollapsed = templateSubtreeRoot
      ? findNodeById(templateSubtreeRoot, nodeId)?.node.collapsed ?? false
      : false
    setTemplateSubtreeCollapsed(current => ({
      ...current,
      [nodeId]: !currentCollapsed,
    }))
  }

  /**
   * Переключает сворачивание узла в выбранном подшаблоне.
   */
  const handleCollapseTemplateSubtreeNode = (nodeId: string) => {
    if (!selectedTemplateNodeName) {
      return
    }

    setTemplates((currentTemplates) => {
      const currentTree = currentTemplates[selectedTemplateNodeName]
      if (!currentTree) {
        return currentTemplates
      }

      return {
        ...currentTemplates,
        [selectedTemplateNodeName]: toggleNodeCollapsed(currentTree, nodeId),
      }
    })
  }

  /**
   * Переключает сворачивание узла в дереве.
   */
  const handleCollapse = (nodeId: string) => {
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
   * Перемещает узлы в instance-items переиспользуемого шаблона.
   */
  const handleSwapTemplateInstanceNode = (fromParentId: string, fromIndex: number, toParentId: string, toIndex: number) => {
    if (!templateSubtreeRoot) {
      return
    }

    const nextRoot = moveNode(templateSubtreeRoot, fromParentId, fromIndex, toParentId, toIndex)
    updateTemplateInstanceItems(nextRoot, [fromParentId, toParentId])
  }

  /**
   * Перемещает узлы внутри выбранного подшаблона.
   */
  const handleSwapTemplateSubtreeNode = (fromParentId: string, fromIndex: number, toParentId: string, toIndex: number) => {
    if (!selectedTemplateNodeName) {
      return
    }

    setTemplates((currentTemplates) => {
      const currentTree = currentTemplates[selectedTemplateNodeName]
      if (!currentTree) {
        return currentTemplates
      }

      return {
        ...currentTemplates,
        [selectedTemplateNodeName]: moveNode(currentTree, fromParentId, fromIndex, toParentId, toIndex),
      }
    })
  }

  /**
   * Перемещает узлы между контейнерами или внутри одного контейнера.
   */
  const handleSwapNode = (fromParentId: string, fromIndex: number, toParentId: string, toIndex: number) => {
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
    setShowTemplateSubtree(false)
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
    setShowTemplateSubtree(false)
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
    setShowTemplateSubtree(false)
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
    setEntries(currentEntries => currentEntries.map((entry, index) => (
      index === entryIndex ? nextEntry : entry
    )))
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
                      setShowTemplateSubtree(false)
                    }
                    else {
                      setShowTemplateSubtree(false)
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
                      root={templateSubtreeRoot ?? activeTree}
                      selectedId={templateSubtreeRoot ? (templateSubtreeSelectedId ?? templateSubtreeRoot.id) : selectedIdSafe}
                      onSelect={(nodeId) => {
                        if (templateSubtreeRoot && selectedTemplateNode) {
                          setTemplateNodeSelection({
                            hostId: selectedTemplateNode.id,
                            selectedId: nodeId,
                          })
                          setInspectorTarget('node')
                          return
                        }

                        const nextNode = findNodeById(activeTree, nodeId)?.node
                        const templateName = nextNode?.type === 'template' && typeof nextNode.template_name === 'string'
                          ? nextNode.template_name
                          : ''
                        const templateTree = templateName ? templates[templateName] : null

                        setSelectedId(nodeId)
                        setInspectorTarget('node')

                        if (nextNode?.type === 'template' && templateTree) {
                          setShowTemplateSubtree(true)
                          setTemplateSubtreeCollapsed({})
                          setTemplateNodeSelection({
                            hostId: nextNode.id,
                            selectedId: templateTree.id,
                          })
                          return
                        }

                        setShowTemplateSubtree(false)
                      }}
                      onSwap={templateSubtreeRoot ? handleSwapTemplateSubtreeNode : handleSwapNode}
                      onRemove={templateSubtreeRoot ? handleRemoveTemplateSubtreeNode : handleRemoveNode}
                      onCollapse={templateSubtreeRoot ? handleCollapseTemplateSubtreeNode : handleCollapse}
                      onAdd={templateSubtreeRoot ? handleAddTemplateSubtreeComponent : handleAddComponent}
                      activeTemplateName={templateSubtreeRoot ? selectedTemplateNodeName : activeTemplateName}
                      mode="template"
                      contextLabel={templateSubtreeRoot ? 'Шаблон:' : undefined}
                      onBack={templateSubtreeRoot ? () => setShowTemplateSubtree(false) : undefined}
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
                      root={templateSubtreeRoot ?? activeTree}
                      selectedId={templateSubtreeRoot ? (templateSubtreeSelectedId ?? templateSubtreeRoot.id) : selectedIdSafe}
                      onSelect={(nodeId) => {
                        if (templateSubtreeRoot && selectedTemplateNode) {
                          setTemplateNodeSelection({
                            hostId: selectedTemplateNode.id,
                            selectedId: nodeId,
                          })
                          setInspectorTarget('node')
                          return
                        }

                        setSelectedId(nodeId)
                        setInspectorTarget('node')
                        const nextNode = findNodeById(activeTree, nodeId)?.node
                        const canOpenTemplate = nextNode?.type === 'template'
                          && typeof nextNode.template_name === 'string'
                          && Boolean(templates[nextNode.template_name])
                        if (canOpenTemplate) {
                          setShowTemplateSubtree(true)
                          setTemplateSubtreeCollapsed({})
                        }
                        else {
                          setShowTemplateSubtree(false)
                        }
                      }}
                      onSwap={templateSubtreeRoot ? handleSwapTemplateInstanceNode : handleSwapNode}
                      onRemove={templateSubtreeRoot ? handleRemoveTemplateInstanceNode : handleRemoveNode}
                      onCollapse={templateSubtreeRoot ? handleCollapseTemplateInstanceNode : handleCollapse}
                      onAdd={templateSubtreeRoot ? handleAddTemplateInstanceComponent : handleAddComponent}
                      activeTemplateName={templateSubtreeRoot ? selectedTemplateNodeName : activeTemplateName}
                      mode={templateSubtreeRoot ? 'template' : 'entry'}
                      contextLabel={templateSubtreeRoot ? 'Шаблон:' : undefined}
                      onBack={templateSubtreeRoot ? () => setShowTemplateSubtree(false) : undefined}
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
                root={templateSubtreeRoot ?? activeTree}
                selectedId={templateSubtreeRoot ? (templateSubtreeSelectedId ?? templateSubtreeRoot.id) : selectedIdSafe}
                onUpdate={templateSubtreeRoot
                  ? (mode === 'entry' ? handleUpdateTemplateInstanceNode : handleUpdateTemplateSubtreeNode)
                  : handleUpdateNode}
                entry={templateSubtreeRoot && templateNodeEntry
                  ? (templateNodeEntry as BuilderEntry)
                  : selectedEntry}
                entryIndex={templateSubtreeRoot ? (mode === 'entry' ? selectedEntryIndexSafe : 0) : selectedEntryIndexSafe}
                onUpdateEntry={templateSubtreeRoot && selectedTemplateNode
                  ? (_entryIndex, nextEntry) => {
                      if (mode === 'entry') {
                        handleUpdateTemplateNodeEntryInEntry(selectedEntryIndexSafe, selectedTemplateNode.id, nextEntry)
                        return
                      }

                      handleUpdateTemplateNodeEntry(selectedTemplateNode.id, nextEntry)
                    }
                  : handleUpdateEntry}
                templates={Object.keys(templates)}
                mode={mode === 'entry' ? 'entry' : 'template'}
                target={inspectorTarget}
                activeTemplateName={templateSubtreeRoot ? selectedTemplateNodeName : activeTemplateName}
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
