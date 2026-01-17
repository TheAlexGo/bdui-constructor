import type { BuilderComponentType } from '@/entities/builder'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { builderComponentsRegistry } from '@/entities/builder'
import styles from './Builder.module.css'

interface RegistryPaletteProps {
  /**
   * Обработчик добавления нового компонента в дерево.
   */
  onAdd: (type: BuilderComponentType) => void
}

/**
 * Панель добавления компонентов через Sheet.
 */
export function RegistryPalette({ onAdd }: RegistryPaletteProps) {
  const [query, setQuery] = useState('')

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

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button size="sm" variant="secondary">
          Добавить блок
        </Button>
      </SheetTrigger>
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
