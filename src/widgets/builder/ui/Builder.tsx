import type { Var } from '@ok/bdui-renderer'
import type { BuilderEntry } from '@/entities/builder'
import { BDUIRenderer } from '@ok/bdui-renderer'
import classNames from 'classnames'

import { useCallback, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable'

import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { createBuilderId, createDefaultTree, sanitizeOverridesForTemplate } from '@/entities/builder'
import { createEntry, getNextTemplateName } from '../lib/builderUtils'
import { useBuilderActions } from '../model/useBuilderActions'
import { useBuilderContextStack } from '../model/useBuilderContextStack'
import { useBuilderSerialization } from '../model/useBuilderSerialization'
import { useBuilderState } from '../model/useBuilderState'
import { useClipboardJson } from '../model/useClipboardJson'
import { useLoadSerializedTree } from '../model/useLoadSerializedTree'
import styles from './Builder.module.css'
import { EntriesPanel } from './EntriesPanel'
import { InspectorPanel } from './InspectorPanel'
import { JsonPanel } from './JsonPanel'
import { LoadDialog } from './LoadDialog'
import { PreviewPanel } from './PreviewPanel'
import { ServerDataPanel } from './ServerDataPanel'
import { ServerVarsPanel } from './ServerVarsPanel'
import { TemplatesPanel } from './TemplatesPanel'
import { TreeExplorer } from './TreeExplorer'
import { VariablesPanel } from './VariablesPanel'

/**
 * Главный виджет конструктора BDUI-интерфейсов.
 */
function Builder() {
  const {
    templates,
    setTemplates,
    selectedTemplate,
    setSelectedTemplate,
    selectedId,
    setSelectedId,
    entries,
    setEntries,
    selectedEntryIndex,
    setSelectedEntryIndex,
    mode,
    setMode,
    inspectorTarget,
    setInspectorTarget,
    variables,
    setVariables,
    serverVars,
    setServerVars,
    serverData,
    setServerData,
    fallbackTemplateName,
    selectedEntryIndexSafe,
    selectedEntry,
    selectedEntryId,
    baseTemplateName,
  } = useBuilderState()

  const {
    editContextStack,
    contextTreeStack,
    activeContextIndex,
    activeTree,
    activeOwnerMap,
    activeOverrides,
    activeTemplateName,
    selectedIdSafe,
    visibleContextStack,
    breadcrumbs,
    bannedTemplates,
    resetEditContextStack,
    enterOverride,
    navigateBack,
    isTemplateContext,
  } = useBuilderContextStack({
    templates,
    selectedEntry,
    selectedId,
    baseTemplateName,
    setSelectedId,
    setInspectorTarget,
  })

  const {
    handleAddComponent,
    handleAddTemplateRef,
    handleUpdateNode,
    handleUpdateTemplateRef,
    handleRemoveNode,
    handleCollapse,
    handleSwapNode,
  } = useBuilderActions({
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
  })

  const { serializedTree, rendererProps } = useBuilderSerialization({
    templates,
    entries,
    variables,
    mode,
    activeTemplateName,
    activeTree,
    serverVars,
    serverData,
  })

  const { copyError, handleCopyTree } = useClipboardJson()
  const [isLoadOpen, setIsLoadOpen] = useState(false)
  const { loadError, handleLoadTree } = useLoadSerializedTree({
    setTemplates,
    setEntries,
    setVariables,
    setSelectedTemplate,
    setSelectedEntryIndex,
    setMode,
    setInspectorTarget,
    setSelectedId,
    setIsLoadOpen,
    resetEditContextStack,
  })

  const templatesList = useMemo(() => Object.keys(templates), [templates])
  const allowStructureEditing = true

  const handleModeChange = useCallback((value: string) => {
    if (value !== 'template' && value !== 'entry' && value !== 'variables' && value !== 'server') {
      return
    }

    setMode(value)
    if (value === 'template') {
      setInspectorTarget('node')
      const nextTemplate = templates[selectedTemplate] ? selectedTemplate : baseTemplateName
      if (nextTemplate) {
        resetEditContextStack('template', nextTemplate, nextTemplate)
      }
    }
    else if (value === 'entry') {
      const entryIndex = selectedEntryIndexSafe ?? 0
      const entry = entries[entryIndex]
      if (entry?.template_name) {
        resetEditContextStack('entries', entry.template_name, `Entry ${entryIndex + 1}`)
      }
    }
    else if (value === 'variables') {
      setInspectorTarget('node')
    }
  }, [
    baseTemplateName,
    entries,
    resetEditContextStack,
    selectedEntryIndexSafe,
    selectedTemplate,
    setInspectorTarget,
    setMode,
    templates,
  ])

  const handleSelectNode = useCallback((nodeId: string) => {
    setSelectedId(nodeId)
    setInspectorTarget('node')
  }, [setInspectorTarget, setSelectedId])

  const handleSelectTemplate = useCallback((templateName: string) => {
    setSelectedTemplate(templateName)
    setSelectedId(templates[templateName]?.id ?? selectedId)
    setMode('template')
    setInspectorTarget('node')
    resetEditContextStack('template', templateName, templateName)
  }, [
    resetEditContextStack,
    selectedId,
    setInspectorTarget,
    setMode,
    setSelectedId,
    setSelectedTemplate,
    templates,
  ])

  const handleCreateTemplate = useCallback((templateName: string) => {
    const name = getNextTemplateName(templateName, templates)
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
  }, [
    resetEditContextStack,
    setInspectorTarget,
    setMode,
    setSelectedId,
    setSelectedTemplate,
    setTemplates,
    templates,
  ])

  const handleRemoveTemplate = useCallback((templateName: string) => {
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
  }, [
    resetEditContextStack,
    selectedEntryId,
    selectedId,
    setEntries,
    setSelectedEntryIndex,
    setSelectedId,
    setSelectedTemplate,
    setTemplates,
    templates,
  ])

  const handleAddEntry = useCallback(() => {
    const templateName = activeTemplateName || selectedTemplate || fallbackTemplateName
    if (!templateName) {
      return
    }

    setEntries((currentEntries) => {
      const nextEntries = [...currentEntries, createEntry(templateName, createBuilderId)]
      setSelectedEntryIndex(nextEntries.length - 1)
      return nextEntries
    })
    if (mode === 'entry') {
      resetEditContextStack('entries', templateName, `Entry ${entries.length + 1}`)
      setInspectorTarget('node')
    }
  }, [
    activeTemplateName,
    entries.length,
    fallbackTemplateName,
    mode,
    resetEditContextStack,
    selectedTemplate,
    setEntries,
    setInspectorTarget,
    setSelectedEntryIndex,
  ])

  const handleRemoveEntry = useCallback((entryIndex: number) => {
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
  }, [mode, resetEditContextStack, setEntries, setSelectedEntryIndex])

  const handleSelectEntry = useCallback((entryIndex: number) => {
    setSelectedEntryIndex(entryIndex)
    setMode('entry')
    setInspectorTarget('entry')
    const entry = entries[entryIndex]
    if (entry?.template_name) {
      resetEditContextStack('entries', entry.template_name, `Entry ${entryIndex + 1}`)
    }
  }, [entries, resetEditContextStack, setInspectorTarget, setMode, setSelectedEntryIndex])

  const handleReorderEntries = useCallback((nextEntries: BuilderEntry[]) => {
    setEntries(nextEntries)
    if (!selectedEntryId) {
      return
    }

    const nextIndex = nextEntries.findIndex(entry => entry.id === selectedEntryId)
    if (nextIndex >= 0) {
      setSelectedEntryIndex(nextIndex)
    }
  }, [selectedEntryId, setEntries, setSelectedEntryIndex])

  const handleUpdateEntry = useCallback((entryIndex: number, nextEntry: BuilderEntry) => {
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
      // НЕ сбрасываем inspectorTarget - оставляем как есть
      // Если был 'entry' - останется 'entry', если был 'node' - останется 'node'
    }
  }, [mode, resetEditContextStack, selectedEntryIndexSafe, setEntries, templates])

  const handleOpenLoad = useCallback(() => {
    setIsLoadOpen(true)
  }, [])

  const handleCopy = useCallback(() => {
    handleCopyTree(serializedTree)
  }, [handleCopyTree, serializedTree])

  const handleAddVariable = useCallback((variable: Var) => {
    setVariables(current => ({
      ...current,
      [variable.name]: variable,
    }))
  }, [setVariables])

  const handleUpdateVariable = useCallback((oldName: string, variable: Var) => {
    setVariables((current) => {
      const next = { ...current }
      if (oldName !== variable.name) {
        delete next[oldName]
      }
      next[variable.name] = variable
      return next
    })
  }, [setVariables])

  const handleRemoveVariable = useCallback((name: string) => {
    setVariables((current) => {
      const next = { ...current }
      delete next[name]
      return next
    })
  }, [setVariables])

  if (!activeTree) {
    return null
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
              onCopy={handleCopy}
              onOpenLoad={handleOpenLoad}
              copyError={copyError}
            />
          </SheetContent>
        </Sheet>
      </header>

      <div className={styles.layout}>
        <ResizablePanelGroup orientation="horizontal" className={styles.mainPanels}>
          <ResizablePanel defaultSize={20} minSize={280}>
            <aside className="h-full">
              <Tabs
                value={mode}
                onValueChange={handleModeChange}
                className="flex flex-col h-full"
              >
                <ScrollArea>
                  <TabsList className="w-full">
                    <TabsTrigger value="template" className="w-full">Шаблоны</TabsTrigger>
                    <TabsTrigger value="entry" className="w-full">Entries</TabsTrigger>
                    <TabsTrigger value="variables" className="w-full">Переменные</TabsTrigger>
                    <TabsTrigger value="server" className="w-full">Server (Preview)</TabsTrigger>
                  </TabsList>
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
                <TabsContent value="template" className="flex-1">
                  <ResizablePanelGroup orientation="vertical">
                    <ResizablePanel defaultSize={35} minSize={180}>
                      <TemplatesPanel
                        templates={templatesList}
                        selectedTemplate={selectedTemplate}
                        onSelectTemplate={handleSelectTemplate}
                        onCreateTemplate={handleCreateTemplate}
                        onRemoveTemplate={handleRemoveTemplate}
                      />
                    </ResizablePanel>
                    <ResizableHandle withHandle className={classNames(styles.resizeHandle, styles.horizontal)} />
                    <ResizablePanel defaultSize={65} minSize={270}>
                      <TreeExplorer
                        root={activeTree}
                        selectedId={selectedIdSafe}
                        onSelect={handleSelectNode}
                        onSwap={handleSwapNode}
                        onRemove={handleRemoveNode}
                        onCollapse={handleCollapse}
                        onAdd={handleAddComponent}
                        onAddTemplateRef={handleAddTemplateRef}
                        templates={templatesList}
                        bannedTemplates={bannedTemplates}
                        activeTemplateName={activeTemplateName}
                        mode="template"
                        allowStructureEditing={allowStructureEditing}
                        breadcrumbs={breadcrumbs}
                        onNavigateBack={visibleContextStack.length > 1 ? navigateBack : undefined}
                        onEditTemplateRef={enterOverride}
                      />
                    </ResizablePanel>
                  </ResizablePanelGroup>
                </TabsContent>
                <TabsContent value="entry" className="flex-1">
                  <ResizablePanelGroup orientation="vertical">
                    <ResizablePanel defaultSize={35} minSize={180}>
                      <EntriesPanel
                        entries={entries}
                        selectedEntryIndex={selectedEntryIndex}
                        onSelectEntry={handleSelectEntry}
                        onAddEntry={handleAddEntry}
                        onRemoveEntry={handleRemoveEntry}
                        onReorderEntries={handleReorderEntries}
                      />
                    </ResizablePanel>
                    <ResizableHandle withHandle className={classNames(styles.resizeHandle, styles.horizontal)} />
                    <ResizablePanel defaultSize={65} minSize={270}>
                      <TreeExplorer
                        root={activeTree}
                        selectedId={selectedIdSafe}
                        onSelect={handleSelectNode}
                        onSwap={handleSwapNode}
                        onRemove={handleRemoveNode}
                        onCollapse={handleCollapse}
                        onAdd={handleAddComponent}
                        onAddTemplateRef={handleAddTemplateRef}
                        templates={templatesList}
                        bannedTemplates={bannedTemplates}
                        activeTemplateName={activeTemplateName}
                        mode="entry"
                        allowStructureEditing={allowStructureEditing}
                        breadcrumbs={breadcrumbs}
                        onNavigateBack={visibleContextStack.length > 1 ? navigateBack : undefined}
                        onEditTemplateRef={enterOverride}
                      />
                    </ResizablePanel>
                  </ResizablePanelGroup>
                </TabsContent>
                <TabsContent value="variables" className="flex-1">
                  <VariablesPanel
                    variables={variables}
                    onAdd={handleAddVariable}
                    onUpdate={handleUpdateVariable}
                    onRemove={handleRemoveVariable}
                  />
                </TabsContent>
                <TabsContent value="server" className="flex-1">
                  <ResizablePanelGroup orientation="vertical">
                    <ResizablePanel defaultSize={50} minSize={200}>
                      <ServerVarsPanel
                        serverVars={serverVars}
                        onUpdate={setServerVars}
                      />
                    </ResizablePanel>
                    <ResizableHandle withHandle className={classNames(styles.resizeHandle, styles.horizontal)} />
                    <ResizablePanel defaultSize={50} minSize={200}>
                      <ServerDataPanel
                        serverData={serverData}
                        onUpdate={setServerData}
                      />
                    </ResizablePanel>
                  </ResizablePanelGroup>
                </TabsContent>
              </Tabs>
            </aside>
          </ResizablePanel>
          <ResizableHandle withHandle className={styles.resizeHandle} />
          <ResizablePanel defaultSize={40} minSize={400} className={styles.resizablePanel}>
            <PreviewPanel>
              <BDUIRenderer key={JSON.stringify(rendererProps)} {...rendererProps} />
            </PreviewPanel>
          </ResizablePanel>
          <ResizableHandle withHandle className={styles.resizeHandle} />
          <ResizablePanel defaultSize={20} minSize={280}>
            <aside className={styles.rightColumn}>
              <InspectorPanel
                root={activeTree}
                selectedId={selectedIdSafe}
                onUpdate={handleUpdateNode}
                entry={selectedEntry}
                entryIndex={selectedEntryIndexSafe}
                onUpdateEntry={handleUpdateEntry}
                templates={templatesList}
                bannedTemplates={bannedTemplates}
                mode={mode}
                target={inspectorTarget}
                onUpdateTemplateRef={handleUpdateTemplateRef}
                variables={variables}
                serverData={serverData}
                serverVars={serverVars}
                allTemplates={templates}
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
