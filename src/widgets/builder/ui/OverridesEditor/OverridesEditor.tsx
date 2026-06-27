import type { OverrideNode, OverrideType } from './types'
import type { JsonValue } from '@/bdui/prerender'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { OverrideItem } from './OverrideItem'
import styles from './OverridesEditor.module.css'

interface OverridesEditorProps {
  overrides: Record<string, JsonValue>
  onChange: (overrides: Record<string, JsonValue>) => void
}

export function OverridesEditor({ overrides, onChange }: OverridesEditorProps) {
  // Convert flat overrides map to tree nodes
  const [nodes, setNodes] = useState<OverrideNode[]>(() =>
    Object.entries(overrides).map(([key, value]) => ({
      id: crypto.randomUUID(),
      key,
      type: detectType(value),
      value,
      isOpen: true,
      children: [], // Simplified for now
    })),
  )

  const handleUpdate = (id: string, updates: Partial<OverrideNode>) => {
    const updatedNodes = nodes.map(node => node.id === id ? { ...node, ...updates } : node)
    setNodes(updatedNodes)

    // Reconstruct and trigger onChange
    const reconstructed: Record<string, JsonValue> = {}
    updatedNodes.forEach((node) => {
      reconstructed[node.key] = node.value
    })
    onChange(reconstructed)
  }

  const handleAdd = (_parentId: string | null, _type: OverrideType) => {
    const newNode: OverrideNode = {
      id: crypto.randomUUID(),
      key: `field_${nodes.length + 1}`,
      type: 'static',
      value: '',
      isOpen: true,
    }
    const updated = [...nodes, newNode]
    setNodes(updated)

    const reconstructed: Record<string, JsonValue> = {}
    updated.forEach((node) => {
      reconstructed[node.key] = node.value
    })
    onChange(reconstructed)
  }

  const handleRemove = (id: string) => {
    const filtered = nodes.filter(node => node.id !== id)
    setNodes(filtered)

    const reconstructed: Record<string, JsonValue> = {}
    filtered.forEach((node) => {
      reconstructed[node.key] = node.value
    })
    onChange(reconstructed)
  }

  return (
    <div className={styles.editorRoot}>
      <div className={styles.toolbar}>
        <Button size="sm" onClick={() => handleAdd(null, 'static')}>
          <Plus size={14} className="mr-2" />
          Add Override
        </Button>
      </div>

      {nodes.map(node => (
        <OverrideItem
          key={node.id}
          node={node}
          context={{ onUpdate: handleUpdate, onAdd: handleAdd, onRemove: handleRemove }}
        />
      ))}
    </div>
  )
}

function detectType(value: JsonValue): OverrideType {
  if (typeof value === 'string' && value.startsWith('@'))
    return 'ref'
  // Add more detection logic
  return 'static'
}
