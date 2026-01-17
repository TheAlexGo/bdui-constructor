import type { UniqueIdentifier } from '@dnd-kit/core'
import type { RefObject } from 'react'

export interface TreeItem {
  id: UniqueIdentifier
  items: TreeItem[]
  type: 'button' | 'container' | 'input'
  title: string
  description?: string
  collapsed?: boolean
  selected?: boolean
}

export type TreeItems = TreeItem[]

export interface FlattenedItem extends TreeItem {
  parentId: UniqueIdentifier | null
  depth: number
  index: number
}

export type SensorContext = RefObject<{
  items: FlattenedItem[]
  offset: number
}>
