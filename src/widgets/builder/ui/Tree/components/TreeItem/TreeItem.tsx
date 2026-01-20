import type { HTMLAttributes } from 'react'
import classNames from 'classnames'
import { ChevronDown, Pencil, Trash2 } from 'lucide-react'
import React from 'react'
import { Badge } from '@/components/ui/badge.tsx'
import { Button } from '@/components/ui/button.tsx'

import styles from './TreeItem.module.css'

export interface Props extends Omit<HTMLAttributes<HTMLLIElement>, 'id'> {
  childCount?: number
  clone?: boolean
  collapsed?: boolean
  depth: number
  disableInteraction?: boolean
  disableSelection?: boolean
  ghost?: boolean
  handleProps?: any
  indicator?: boolean
  indentationWidth: number
  title: string
  description?: string
  /**
   * Бейдж для обозначения типа узла.
   */
  badge?: string
  selected?: boolean
  onSelect?: () => void
  onCollapse?: () => void
  onRemove?: () => void
  /**
   * Коллбек перехода в редактирование overrides.
   */
  onEdit?: () => void
  wrapperRef?: (node: HTMLLIElement) => void
}

export function TreeItem({ ref, childCount, clone, depth, disableSelection, disableInteraction, ghost, handleProps, indentationWidth, indicator, selected, onSelect, collapsed, onCollapse, onRemove, onEdit, style, title, description, badge, wrapperRef, ...props }: Props & { ref?: React.Ref<HTMLDivElement | null> }) {
  const depthSpacing = indentationWidth * depth

  /**
   * Останавливает всплытие, чтобы удаление не выбирало элемент.
   */
  const handleRemoveClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    onRemove?.()
  }

  /**
   * Останавливает всплытие, чтобы редактирование не меняло выделение.
   */
  const handleEditClick = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    onEdit?.()
  }
  return (
    <li
      className={classNames(
        styles.Wrapper,
        clone && styles.clone,
        ghost && styles.ghost,
        indicator && styles.indicator,
        disableSelection && styles.disableSelection,
        disableInteraction && styles.disableInteraction,
      )}
      ref={wrapperRef}
      style={
        {
          '--padding-spacing': `${depthSpacing}px`,
        } as React.CSSProperties
      }
      {...props}
    >
      <div {...handleProps} className={classNames(styles.TreeItem, selected && styles.selected)} onClick={onSelect} ref={ref} style={style}>
        <div className="flex items-center gap-1">
          {onCollapse && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onCollapse}
              onPointerDown={e => e.stopPropagation()}
              className={classNames(
                styles.Collapse,
                collapsed && styles.collapsed,
              )}
            >
              <ChevronDown />
            </Button>
          )}
          <div className="flex flex-col gap-0.5">
            <div className={styles.treeRowTitle}>
              {title}
              {badge && (
                <Badge variant="secondary" className={styles.treeBadge}>
                  {badge}
                </Badge>
              )}
            </div>
            <div className={styles.treeRowMeta}>{description}</div>
          </div>
        </div>
        {!clone && (
          <div className={styles.treeRowActions}>
            {onEdit && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onPointerDown={event => event.stopPropagation()}
                onClick={handleEditClick}
              >
                <Pencil className="size-4" />
              </Button>
            )}
            {onRemove && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onPointerDown={event => event.stopPropagation()}
                onClick={handleRemoveClick}
              >
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
        )}
        {clone && childCount && childCount > 1
          ? (
              <span className={styles.Count}>{childCount}</span>
            )
          : null}
      </div>
    </li>
  )
}
