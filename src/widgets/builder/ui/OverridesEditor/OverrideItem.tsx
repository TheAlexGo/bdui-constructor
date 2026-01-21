import type { OverrideContext, OverrideNode } from './types'
import { ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import styles from './OverridesEditor.module.css'

interface OverrideItemProps {
  node: OverrideNode
  context: OverrideContext
  depth?: number
}

export function OverrideItem({ node, context, depth = 0 }: OverrideItemProps) {
  const { onUpdate, onAdd, onRemove } = context

  const renderValueEditor = () => {
    switch (node.type) {
      case 'static':
        return (
          <div className={styles.staticValue}>
            <Label>JSON Value</Label>
            <Textarea
              value={JSON.stringify(node.value, null, 2)}
              onChange={(e) => {
                try {
                  onUpdate(node.id, { value: JSON.parse(e.target.value) })
                }
                catch {}
              }}
              rows={5}
              className="font-mono text-xs"
            />
          </div>
        )
      case 'ref':
        return (
          <div className={styles.refEditor}>
            <Label>Variable Reference</Label>
            <Input
              value={(node.value as string)?.replace('@', '') || ''}
              onChange={e => onUpdate(node.id, { value: `@${e.target.value}` })}
              placeholder="variable_name"
              className={styles.refInput}
            />
          </div>
        )
      case 'if':
        // Complex editor implemented in children
        return <div className={styles.blockHint}>Conditional Logic Block</div>
      case 'foreach':
        return <div className={styles.blockHint}>List Iteration Block</div>
      case 'map':
        return <div className={styles.blockHint}>Value Mapping Block</div>
      default:
        return null
    }
  }

  return (
    <Collapsible
      open={node.isOpen}
      onOpenChange={isOpen => onUpdate(node.id, { isOpen })}
      className={styles.nodeItem}
      style={{ marginLeft: depth * 16 }}
    >
      <div className={styles.nodeHeader}>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className={styles.collapseBtn}>
            {node.isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </Button>
        </CollapsibleTrigger>

        <div className={styles.nodeInfo}>
          <span className={styles.nodeKey}>{node.key}</span>
          <Badge variant="outline" className={styles.typeBadge}>{node.type}</Badge>
        </div>

        <Button
          variant="ghost"
          size="sm"
          className={styles.menuBtn}
          onClick={() => onRemove(node.id)}
        >
          <Trash2 size={14} />
        </Button>
      </div>

      <CollapsibleContent className={styles.nodeContent}>
        {renderValueEditor()}
        {node.children?.map(child => (
          <OverrideItem
            key={child.id}
            node={child}
            context={context}
            depth={depth + 1}
          />
        ))}
        {(node.type === 'if' || node.type === 'map') && (
          <Button
            variant="ghost"
            size="sm"
            className={styles.addChildBtn}
            onClick={() => onAdd(node.id, 'static')}
          >
            <Plus size={14} className="mr-2" />
            Add Branch
          </Button>
        )}
      </CollapsibleContent>
    </Collapsible>
  )
}
