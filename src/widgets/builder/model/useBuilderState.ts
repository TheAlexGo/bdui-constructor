import type { Var } from '@ok/bdui-renderer'
import type { BuilderInspectorTarget, BuilderMode } from './types'
import type { JsonValue } from '@/bdui/prerender'
import type { BuilderEntry, BuilderNode } from '@/entities/builder'
import { useEffect, useMemo, useState } from 'react'
import { createBuilderId, createDefaultTree } from '@/entities/builder'
import { getBaseTemplateName, getFallbackTemplateName, getSelectedEntryIndexSafe } from '../lib/builderUtils'

/**
 * Состояние конструктора и вычисляемые значения, связанные с выбором шаблонов и entry.
 */
export function useBuilderState() {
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
  const [mode, setMode] = useState<BuilderMode>('template')
  const [inspectorTarget, setInspectorTarget] = useState<BuilderInspectorTarget>('node')
  const [variables, setVariables] = useState<Record<string, Var>>({})

  // Server variables для prerender (preview только)
  const [serverVars, setServerVars] = useState<Record<string, JsonValue>>(() => {
    try {
      const stored = localStorage.getItem('bdui-constructor-server-vars')
      return stored ? JSON.parse(stored) : {}
    }
    catch {
      return {}
    }
  })

  // Server data (mock payload) для prerender
  const [serverData, setServerData] = useState<Record<string, JsonValue>>(() => {
    try {
      const stored = localStorage.getItem('bdui-constructor-server-data')
      return stored ? JSON.parse(stored) : {}
    }
    catch {
      return {}
    }
  })

  // Сохраняем в localStorage при изменении
  useEffect(() => {
    localStorage.setItem('bdui-constructor-server-vars', JSON.stringify(serverVars))
  }, [serverVars])

  useEffect(() => {
    localStorage.setItem('bdui-constructor-server-data', JSON.stringify(serverData))
  }, [serverData])

  const fallbackTemplateName = useMemo(
    () => getFallbackTemplateName(templates),
    [templates],
  )

  const selectedEntryIndexSafe = useMemo(
    () => getSelectedEntryIndexSafe({ selectedEntryIndex, entries, mode }),
    [entries, mode, selectedEntryIndex],
  )

  const selectedEntry = useMemo(
    () => (selectedEntryIndexSafe !== null ? entries[selectedEntryIndexSafe] : null),
    [entries, selectedEntryIndexSafe],
  )

  const selectedEntryId = selectedEntry?.id ?? null

  const baseTemplateName = useMemo(
    () => getBaseTemplateName({
      mode,
      selectedTemplate,
      selectedEntry,
      templates,
      fallbackTemplateName,
    }),
    [fallbackTemplateName, mode, selectedEntry, selectedTemplate, templates],
  )

  return {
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
  }
}
