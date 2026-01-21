import type { BuilderEntry, BuilderItem, BuilderNode } from '@/entities/builder'

/**
 * Режим конструктора: редактирование шаблона, entry, переменных или server vars/data.
 */
export type BuilderMode = 'template' | 'entry' | 'variables' | 'server'

/**
 * Цель инспектора: редактирование узла или entry.
 */
export type BuilderInspectorTarget = 'node' | 'entry'

/**
 * Данные одного уровня стека контекстов для редактирования overrides.
 */
export interface BuilderContextTreeData {
  /**
   * Виртуальное дерево, применимое к текущему уровню.
   */
  tree: BuilderNode
  /**
   * Карта владения узлами в виртуальном дереве.
   */
  ownerMap: Record<string, string | null> | null
  /**
   * Override-элемент, который применяется на уровне.
   */
  overrides: BuilderEntry | BuilderItem | null
}
