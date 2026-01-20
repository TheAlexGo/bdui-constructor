import type { UniqueIdentifier } from '@dnd-kit/core'

import { Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import styles from './Builder.module.css'

interface TemplatesPanelProps {
  /**
   * Список шаблонов.
   */
  templates: string[]
  /**
   * Имя выбранного шаблона.
   */
  selectedTemplate: string
  /**
   * Коллбек выбора шаблона.
   */
  onSelectTemplate: (templateName: string) => void
  /**
   * Коллбек создания нового шаблона.
   */
  onCreateTemplate: (templateName: string) => void
  /**
   * Коллбек удаления шаблона.
   */
  onRemoveTemplate: (templateName: string) => void
}

/**
 * Панель управления шаблонами без drag-and-drop.
 */
export function TemplatesPanel({
  templates,
  selectedTemplate,
  onSelectTemplate,
  onCreateTemplate,
  onRemoveTemplate,
}: TemplatesPanelProps) {
  const [newTemplateName, setNewTemplateName] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [nameError, setNameError] = useState('')
  const canRemoveTemplate = templates.length > 1
  const isSubmitDisabled = newTemplateName.trim().length === 0
  const sortedTemplates = useMemo(() => [...templates].sort((a, b) => a.localeCompare(b)), [templates])

  /**
   * Создает шаблон и очищает форму ввода.
   */
  const handleCreateTemplate = () => {
    const name = newTemplateName.trim()
    if (!name) {
      return
    }

    const hasDuplicate = templates.some(template => template.toLowerCase() === name.toLowerCase())
    if (hasDuplicate) {
      setNameError('Шаблон с таким названием уже существует.')
      return
    }

    onCreateTemplate(name)
    setNewTemplateName('')
    setNameError('')
    setIsDialogOpen(false)
  }

  /**
   * Управляет открытием диалога и очищает форму при закрытии.
   */
  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open)
    if (!open) {
      setNewTemplateName('')
      setNameError('')
    }
  }

  return (
    <Card className={`${styles.panel} ${styles.panelFill} ${styles.entriesPanel}`}>
      <CardHeader>
        <CardTitle>Шаблоны</CardTitle>
        <CardDescription>Выберите шаблон для редактирования структуры.</CardDescription>
      </CardHeader>
      <CardContent className={`${styles.panelContent} ${styles.panelContentFill}`}>
        <div className={styles.entriesActions}>
          <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline">Новый шаблон</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Новый шаблон</DialogTitle>
                <DialogDescription>
                  Создайте новый template для отдельной структуры интерфейса.
                </DialogDescription>
              </DialogHeader>
              <div className={styles.templateForm}>
                <label className={styles.templateLabel} htmlFor="template-name">
                  Название шаблона
                </label>
                <Input
                  id="template-name"
                  placeholder="Например, profile"
                  value={newTemplateName}
                  onChange={(event) => {
                    setNewTemplateName(event.target.value)
                    setNameError('')
                  }}
                />
                {nameError && <p className={styles.errorText}>{nameError}</p>}
              </div>
              <DialogFooter>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setIsDialogOpen(false)
                    setNewTemplateName('')
                    setNameError('')
                  }}
                >
                  Отмена
                </Button>
                <Button disabled={isSubmitDisabled} onClick={handleCreateTemplate}>
                  Создать
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <div className={styles.entriesScroll}>
          <ScrollArea className={styles.entriesList}>
            <div className={styles.entriesListInner}>
              {sortedTemplates.map(template => (
                <TemplateItem
                  key={template}
                  id={template}
                  isActive={template === selectedTemplate}
                  title={template}
                  onSelect={() => onSelectTemplate(template)}
                  onRemove={() => onRemoveTemplate(template)}
                  canRemove={canRemoveTemplate}
                />
              ))}
              {sortedTemplates.length === 0 && (
                <div className={styles.entriesEmpty}>Создайте первый шаблон, чтобы начать.</div>
              )}
            </div>
          </ScrollArea>
        </div>
      </CardContent>
    </Card>
  )
}

interface TemplateItemProps {
  /**
   * Идентификатор шаблона.
   */
  id: UniqueIdentifier
  /**
   * Признак активного шаблона.
   */
  isActive: boolean
  /**
   * Заголовок шаблона.
   */
  title: string
  /**
   * Коллбек выбора шаблона.
   */
  onSelect: () => void
  /**
   * Коллбек удаления шаблона.
   */
  onRemove: () => void
  /**
   * Возможность удаления шаблона.
   */
  canRemove: boolean
}

/**
 * Элемент списка шаблонов.
 */
function TemplateItem({ id, isActive, title, onSelect, onRemove, canRemove }: TemplateItemProps) {
  return (
    <div
      key={id}
      role="button"
      tabIndex={0}
      className={isActive ? styles.entryItemActive : styles.entryItem}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onSelect()
        }
      }}
    >
      <div className={styles.entryContent}>
        <div className={styles.entryTitle}>{title}</div>
        <div className={styles.entryMeta}>Template</div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Удалить шаблон"
        disabled={!canRemove}
        onPointerDown={(event) => {
          event.stopPropagation()
        }}
        onClick={(event) => {
          event.stopPropagation()
          onRemove()
        }}
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  )
}
