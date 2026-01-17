import type { BuilderComponentType, BuilderEntry, BuilderNode, BuilderSerializedTree } from '@/entities/builder'
import { ActionsRegistry, BDUIRenderer } from '@ok/bdui-renderer'

import { useEffect, useMemo, useState } from 'react'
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
  const [isLoadOpen, setIsLoadOpen] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [copyError, setCopyError] = useState('')

  const actionsRegistry = useMemo(() => new ActionsRegistry(), [])
  const serializedTree = useMemo(() => buildSerializedTree(templates, entries), [templates, entries])

  const selectedEntry = selectedEntryIndex !== null
    && selectedEntryIndex >= 0
    && selectedEntryIndex < entries.length
    ? entries[selectedEntryIndex]
    : null
  const selectedEntryId = selectedEntry?.id
  const selectedEntryIndexSafe = selectedEntry ? selectedEntryIndex : null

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

  useEffect(() => {
    if (!activeTree) {
      return
    }

    const location = findNodeById(activeTree, selectedId)
    if (!location) {
      setSelectedId(activeTree.id)
    }
  }, [activeTree, selectedId])

  useEffect(() => {
    if (mode !== 'entry') {
      return
    }

    if (entries.length === 0) {
      if (selectedEntryIndex !== null) {
        setSelectedEntryIndex(null)
      }
      return
    }

    if (selectedEntryIndex === null || selectedEntryIndex >= entries.length) {
      setSelectedEntryIndex(0)
    }
  }, [entries.length, mode, selectedEntryIndex])

  if (!activeTree) {
    return null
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

      const selected = findNodeById(currentTree, selectedId)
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
                      selectedId={selectedId}
                      onSelect={(nodeId) => {
                        setSelectedId(nodeId)
                        setInspectorTarget('node')
                      }}
                      onSwap={handleSwapNode}
                      onRemove={handleRemoveNode}
                      onCollapse={handleCollapse}
                      onAdd={handleAddComponent}
                      activeTemplateName={activeTemplateName}
                      mode="template"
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
                      selectedId={selectedId}
                      onSelect={(nodeId) => {
                        setSelectedId(nodeId)
                        setInspectorTarget('node')
                      }}
                      onSwap={handleSwapNode}
                      onRemove={handleRemoveNode}
                      onCollapse={handleCollapse}
                      onAdd={handleAddComponent}
                      activeTemplateName={activeTemplateName}
                      mode="entry"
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
                selectedId={selectedId}
                onUpdate={handleUpdateNode}
                entry={selectedEntry}
                entryIndex={selectedEntryIndexSafe}
                onUpdateEntry={handleUpdateEntry}
                templates={Object.keys(templates)}
                mode={mode}
                target={inspectorTarget}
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
