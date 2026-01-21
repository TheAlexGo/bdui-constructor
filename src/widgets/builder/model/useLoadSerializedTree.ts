import type { Var } from '@ok/bdui-renderer'
import type { Dispatch, SetStateAction } from 'react'
import type { BuilderInspectorTarget, BuilderMode } from './types'
import type { BuilderEntry, BuilderNode, BuilderSerializedTree } from '@/entities/builder'
import { useCallback, useState } from 'react'
import { createBuilderId, hydrateStateFromSerialized } from '@/entities/builder'

/**
 * Параметры для загрузки JSON-дерева в состояние конструктора.
 */
export interface LoadSerializedTreeParams {
  /**
   * Сеттер шаблонов.
   */
  setTemplates: Dispatch<SetStateAction<Record<string, BuilderNode>>>
  /**
   * Сеттер entries.
   */
  setEntries: Dispatch<SetStateAction<BuilderEntry[]>>
  /**
   * Сеттер переменных.
   */
  setVariables: Dispatch<SetStateAction<Record<string, Var>>>
  /**
   * Сеттер выбранного шаблона.
   */
  setSelectedTemplate: Dispatch<SetStateAction<string>>
  /**
   * Сеттер выбранного entry.
   */
  setSelectedEntryIndex: Dispatch<SetStateAction<number | null>>
  /**
   * Сеттер режима конструктора.
   */
  setMode: Dispatch<SetStateAction<BuilderMode>>
  /**
   * Сеттер цели инспектора.
   */
  setInspectorTarget: Dispatch<SetStateAction<BuilderInspectorTarget>>
  /**
   * Сеттер выбранного id.
   */
  setSelectedId: Dispatch<SetStateAction<string>>
  /**
   * Сеттер состояния модального окна загрузки.
   */
  setIsLoadOpen: Dispatch<SetStateAction<boolean>>
  /**
   * Сброс стека контекстов редактирования.
   */
  resetEditContextStack: (kind: 'entries' | 'template', templateName: string, label: string) => void
}

/**
 * Загружает JSON и синхронизирует состояние конструктора.
 */
export function useLoadSerializedTree({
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
}: LoadSerializedTreeParams) {
  const [loadError, setLoadError] = useState('')

  const handleLoadTree = useCallback((rawJson: string) => {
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
      setVariables(hydrated.variables)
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
  }, [
    resetEditContextStack,
    setEntries,
    setInspectorTarget,
    setIsLoadOpen,
    setMode,
    setSelectedEntryIndex,
    setSelectedId,
    setSelectedTemplate,
    setTemplates,
    setVariables,
  ])

  return {
    loadError,
    handleLoadTree,
  }
}
