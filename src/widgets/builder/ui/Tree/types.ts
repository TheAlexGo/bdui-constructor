import type { UniqueIdentifier } from '@dnd-kit/core'
import type { RefObject } from 'react'

export interface TreeItem {
  id: UniqueIdentifier
  items: TreeItem[]
  type: string
  title: string
  description?: string
  /**
   * Тип элемента для дерева, влияет на отображение.
   */
  kind?: 'node' | 'template_ref'
  /**
   * Имя шаблона, если элемент является TemplateRef.
   */
  templateName?: string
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
