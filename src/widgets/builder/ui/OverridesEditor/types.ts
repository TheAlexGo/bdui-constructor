import type { JsonValue } from '@/bdui/prerender'

export type OverrideType = 'static' | 'if' | 'foreach' | 'map' | 'ref'

export interface OverrideNode {
  id: string
  key: string
  type: OverrideType
  value: JsonValue
  children?: OverrideNode[]
  isOpen?: boolean
}

export interface OverrideContext {
  onUpdate: (id: string, updates: Partial<OverrideNode>) => void
  onAdd: (parentId: string | null, type: OverrideType) => void
  onRemove: (id: string) => void
}
