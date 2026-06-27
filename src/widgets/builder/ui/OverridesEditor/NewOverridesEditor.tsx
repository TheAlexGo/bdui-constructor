import type { AutocompleteContext } from './serverTypes'
import type { JsonValue } from '@/bdui/prerender'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { OverridePropertyEditor } from './OverridePropertyEditor'
import styles from './OverridesEditor.module.css'

interface NewOverridesEditorProps {
  /**
   * Overrides (nodeId → properties).
   */
  overrides: Record<string, JsonValue>
  /**
   * Обработчик изменения overrides.
   */
  onChange: (overrides: Record<string, JsonValue>) => void
  /**
   * Доступные node IDs из шаблона.
   */
  availableNodeIds: string[]
  /**
   * Контекст автодополнения.
   */
  autocompleteContext: AutocompleteContext
}

/**
 * Новый редактор overrides с поддержкой интерактивных пресетов и items.
 */
export function NewOverridesEditor({
  overrides,
  onChange,
  availableNodeIds,
  autocompleteContext,
}: NewOverridesEditorProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [newNodeId, setNewNodeId] = useState('')
  const handleAddNodeOverride = () => {
    if (!newNodeId || overrides[newNodeId])
      return

    onChange({
      ...overrides,
      [newNodeId]: {},
    })
    setSelectedNodeId(newNodeId)
    setNewNodeId('')
  }

  const handleRemoveNodeOverride = (nodeId: string) => {
    const { [nodeId]: _, ...rest } = overrides
    onChange(rest)
    if (selectedNodeId === nodeId) {
      // При удалении выбираем другой node, чтобы избежать прыжка
      const remainingNodeIds = Object.keys(rest)
      setSelectedNodeId(remainingNodeIds.length > 0 ? remainingNodeIds[0] : null)
    }
  }

  const handleUpdateNodeOverride = (nodeId: string, properties: Record<string, JsonValue>) => {
    onChange({
      ...overrides,
      [nodeId]: properties,
    })
  }

  const nodeIds = Object.keys(overrides)

  return (
    <div className={styles.editorRoot}>
      <div className={styles.toolbar}>
        <div style={{ display: 'flex', gap: '8px', flex: 1 }}>
          <Input
            value={newNodeId}
            onChange={e => setNewNodeId(e.target.value)}
            placeholder="Node ID"
            list="available-node-ids"
            style={{ flex: 1 }}
          />
          <datalist id="available-node-ids">
            {availableNodeIds.map(id => (
              <option key={id} value={id} />
            ))}
          </datalist>
          <Button size="sm" onClick={handleAddNodeOverride} disabled={!newNodeId}>
            <Plus size={14} className="mr-2" />
            Добавить Override
          </Button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px' }}>
        {/* Список node IDs */}
        <div style={{ width: '200px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <Label>Node IDs</Label>
          {nodeIds.length === 0 && (
            <p className={styles.fieldHint}>Нет overrides</p>
          )}
          {nodeIds.map((nodeId) => {
            const isSelected = selectedNodeId === nodeId
            return (
              <div
                key={nodeId}
                style={{
                  padding: '8px',
                  background: isSelected ? 'rgba(59, 130, 246, 0.1)' : 'rgba(248, 250, 252, 0.5)',
                  border: `1px solid ${isSelected ? 'rgba(59, 130, 246, 0.3)' : 'rgba(148, 163, 184, 0.2)'}`,
                  borderRadius: '4px',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
                onClick={() => setSelectedNodeId(nodeId)}
              >
                <span className={styles.nodeKey}>{nodeId}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleRemoveNodeOverride(nodeId)
                  }}
                  style={{ padding: '2px', height: 'auto' }}
                >
                  ×
                </Button>
              </div>
            )
          })}
        </div>

        {/* Редактор свойств выбранного node */}
        <div style={{ flex: 1 }}>
          {selectedNodeId && overrides[selectedNodeId] !== undefined && (
            <OverridePropertyEditor
              nodeId={selectedNodeId}
              properties={overrides[selectedNodeId] as Record<string, JsonValue>}
              onChange={props => handleUpdateNodeOverride(selectedNodeId, props)}
              autocompleteContext={autocompleteContext}
            />
          )}
          {!selectedNodeId && (
            <div style={{ padding: '24px', textAlign: 'center', color: 'rgba(15, 23, 42, 0.4)' }}>
              Выберите node ID для редактирования
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
