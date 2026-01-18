import type { HTMLAttributes } from 'react'
import classNames from 'classnames'
import { ChevronDown, Trash2 } from 'lucide-react'
import React from 'react'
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
  selected?: boolean
  onSelect?: () => void
  onCollapse?: () => void
  onRemove?: () => void
  wrapperRef?: (node: HTMLLIElement) => void
}

export function TreeItem({ ref, childCount, clone, depth, disableSelection, disableInteraction, ghost, handleProps, indentationWidth, indicator, selected, onSelect, collapsed, onCollapse, onRemove, style, title, description, wrapperRef, ...props }: Props & { ref?: React.Ref<HTMLDivElement | null> }) {
  const depthSpacing = indentationWidth * depth

  /**
   * Останавливает всплытие, чтобы удаление не выбирало элемент.
   */
  const handleRemoveClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    onRemove?.()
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
      <div
        {...handleProps}
        role="button"
        tabIndex={0}
        className={classNames(styles.TreeItem, selected && styles.selected)}
        onClick={onSelect}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            onSelect?.()
          }
        }}
        ref={ref}
        style={style}
      >
        <div className="flex items-center gap-1">
          {onCollapse && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={(event) => {
                event.stopPropagation()
                onCollapse()
              }}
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
            <div className={styles.treeRowTitle}>{title}</div>
            <div className={styles.treeRowMeta}>{description}</div>
          </div>
        </div>
        {!clone && onRemove && (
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
        {clone && childCount && childCount > 1
          ? (
              <span className={styles.Count}>{childCount}</span>
            )
          : null}
      </div>
    </li>
  )
}
