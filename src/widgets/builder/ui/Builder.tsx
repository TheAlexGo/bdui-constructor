import type { BuilderComponentType, BuilderNode, BuilderSerializedTree } from '@/entities/builder'
import { ActionsRegistry, BDUIRenderer } from '@ok/bdui-renderer'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable'

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import {
  appendChildNode,
  builderComponentsByType,
  buildSerializedTree,
  createBuilderId,
  createBuilderNode,
  createDefaultTree,
  findNodeById,
  hydrateTreeFromSerialized,
  moveNode,
  removeNodeById,
  toggleNodeCollapsed,
  updateNodeById,
} from '@/entities/builder'
import { componentsRegistry } from '@/renderer'
import styles from './Builder.module.css'
import { InspectorPanel } from './InspectorPanel'
import { JsonPanel } from './JsonPanel'
import { LoadDialog } from './LoadDialog'
import { PreviewPanel } from './PreviewPanel'
import { TreeExplorer } from './TreeExplorer'

/**
 * Главный виджет конструктора BDUI-интерфейсов.
 */
function Builder() {
  const [tree, setTree] = useState<BuilderNode>(() => createDefaultTree())
  const [selectedId, setSelectedId] = useState<string>(tree.id)
  const [isLoadOpen, setIsLoadOpen] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [copyError, setCopyError] = useState('')

  const actionsRegistry = useMemo(() => new ActionsRegistry(), [])
  const serializedTree = useMemo(() => buildSerializedTree(tree), [tree])

  const rendererProps = useMemo(() => {
    return {
      componentsRegistry,
      actionsRegistry,
      templates: serializedTree.templates,
      entries: serializedTree.entries,
      variables: serializedTree.variables,
    }
  }, [actionsRegistry, serializedTree])

  /**
   * Создает новый элемент и добавляет его в выбранный контейнер.
   */
  const handleAddComponent = (type: BuilderComponentType) => {
    const newNode = createBuilderNode(type)

    setTree((currentTree) => {
      const selected = findNodeById(currentTree, selectedId)
      const targetId = selected && builderComponentsByType[selected.node.type].isContainer
        ? selected.node.id
        : currentTree.id

      return appendChildNode(currentTree, targetId, newNode)
    })

    setSelectedId(newNode.id)
  }

  /**
   * Обновляет свойства выбранного узла.
   */
  const handleUpdateNode = (nodeId: string, nextValues: Record<string, unknown>) => {
    setTree((currentTree) => {
      return updateNodeById(currentTree, nodeId, node => ({
        ...node,
        ...nextValues,
      }))
    })
  }

  /**
   * Удаляет узел по id.
   */
  const handleRemoveNode = (nodeId: string) => {
    if (nodeId === tree.id) {
      return
    }

    setTree((currentTree) => {
      const location = findNodeById(currentTree, nodeId)
      if (!location) {
        return currentTree
      }

      setSelectedId((prevSelectedId) => {
        if (prevSelectedId !== nodeId) {
          return prevSelectedId
        }

        return location.parent?.id ?? currentTree.id
      })

      return removeNodeById(currentTree, nodeId)
    })
  }

  /**
   * Переключает сворачивание узла в дереве.
   */
  const handleCollapse = (nodeId: string) => {
    setTree(currentTree => toggleNodeCollapsed(currentTree, nodeId))
  }

  /**
   * Перемещает узлы между контейнерами или внутри одного контейнера.
   */
  const handleSwapNode = (fromParentId: string, fromIndex: number, toParentId: string, toIndex: number) => {
    setTree(currentTree => moveNode(currentTree, fromParentId, fromIndex, toParentId, toIndex))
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
      const hydrated = hydrateTreeFromSerialized(parsed, createBuilderId)

      if (!hydrated) {
        setLoadError('Не удалось найти шаблон root в загруженном JSON.')
        return
      }

      setTree(hydrated)
      setSelectedId(hydrated.id)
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
          <ResizablePanel defaultSize={20} minSize={18} className={styles.resizablePanel}>
            <aside className={styles.leftColumn}>
              <TreeExplorer
                root={tree}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onSwap={handleSwapNode}
                onRemove={handleRemoveNode}
                onCollapse={handleCollapse}
                onAdd={handleAddComponent}
              />
            </aside>
          </ResizablePanel>
          <ResizableHandle withHandle className={styles.resizeHandle} />
          <ResizablePanel defaultSize={74} minSize={40} className={styles.resizablePanel}>
            <PreviewPanel>
              <BDUIRenderer key={JSON.stringify(rendererProps)} {...rendererProps} />
            </PreviewPanel>
          </ResizablePanel>
        </ResizablePanelGroup>

        <aside className={styles.rightColumn}>
          <InspectorPanel
            root={tree}
            selectedId={selectedId}
            onUpdate={handleUpdateNode}
          />
        </aside>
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
