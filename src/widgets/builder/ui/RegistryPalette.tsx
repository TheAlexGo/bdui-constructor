import type { BuilderComponentType } from '@/entities/builder'
import { PlusIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip.tsx'
import { builderComponentsRegistry } from '@/entities/builder'
import styles from './Builder.module.css'

interface RegistryPaletteProps {
  /**
   * Обработчик добавления нового компонента в дерево.
   */
  onAdd: (type: BuilderComponentType) => void
  /**
   * Обработчик добавления TemplateRef.
   */
  onAddTemplateRef: (templateName: string) => void
  /**
   * Список доступных шаблонов.
   */
  templates: string[]
  /**
   * Список запрещенных шаблонов.
   */
  bannedTemplates: string[]
}

/**
 * Панель добавления компонентов через Sheet.
 */
export function RegistryPalette({ onAdd, onAddTemplateRef, templates, bannedTemplates }: RegistryPaletteProps) {
  const [query, setQuery] = useState('')
  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false)

  /**
   * Отфильтрованный список компонентов по строке поиска.
   */
  const filteredComponents = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) {
      return builderComponentsRegistry
    }

    return builderComponentsRegistry.filter(component => (
      component.title.toLowerCase().includes(normalizedQuery)
      || component.description.toLowerCase().includes(normalizedQuery)
      || component.type.toLowerCase().includes(normalizedQuery)
    ))
  }, [query])

  const availableTemplates = useMemo(
    () => templates.filter(template => !bannedTemplates.includes(template)),
    [bannedTemplates, templates],
  )

  return (
    <Sheet>
      <Tooltip>
        <TooltipTrigger asChild>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon-sm">
              <PlusIcon className="size-4" />
            </Button>
          </SheetTrigger>
        </TooltipTrigger>
        <TooltipContent>
          <p>Добавить блок</p>
        </TooltipContent>
      </Tooltip>
      <SheetContent side="left" className={styles.paletteSheet}>
        <SheetHeader className={styles.paletteSheetHeader}>
          <SheetTitle>Палитра блоков</SheetTitle>
          <SheetDescription>Найдите компонент и добавьте его в структуру.</SheetDescription>
        </SheetHeader>
        <div className={styles.paletteSearch}>
          <label className={styles.paletteSearchLabel} htmlFor="palette-search">
            Поиск по registry
          </label>
          <Input
            id="palette-search"
            placeholder="Введите название или тип"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        </div>
        <ScrollArea className={styles.paletteScroll}>
          <div className={styles.paletteGrid}>
            <div className={styles.paletteItem}>
              <div className={styles.paletteText}>
                <div className={styles.paletteTitle}>Шаблон</div>
                <div className={styles.paletteDescription}>
                  Ссылка на готовый template с собственными overrides.
                </div>
              </div>
              <Button size="sm" variant="secondary" onClick={() => setIsTemplateDialogOpen(true)}>
                Выбрать
              </Button>
              <Dialog open={isTemplateDialogOpen} onOpenChange={setIsTemplateDialogOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Выбор шаблона</DialogTitle>
                    <DialogDescription>Укажите template, который будет вставлен как ссылка.</DialogDescription>
                  </DialogHeader>
                  <div className={styles.templateSelectList}>
                    {availableTemplates.length > 0
                      ? availableTemplates.map(template => (
                          <Button
                            key={template}
                            variant="outline"
                            className={styles.templateSelectItem}
                            onClick={() => {
                              onAddTemplateRef(template)
                              setIsTemplateDialogOpen(false)
                            }}
                          >
                            {template}
                          </Button>
                        ))
                      : (
                          <div className={styles.templateSelectEmpty}>
                            Нет доступных шаблонов для выбора. Проверьте ограничения.
                          </div>
                        )}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            {filteredComponents.map(component => (
              <div key={component.type} className={styles.paletteItem}>
                <div className={styles.paletteText}>
                  <div className={styles.paletteTitle}>{component.title}</div>
                  <div className={styles.paletteDescription}>{component.description}</div>
                </div>
                <Button size="sm" onClick={() => onAdd(component.type)}>
                  Добавить
                </Button>
              </div>
            ))}
            {filteredComponents.length === 0 && (
              <div className={styles.paletteEmpty}>
                Ничего не найдено. Попробуйте изменить запрос.
              </div>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
