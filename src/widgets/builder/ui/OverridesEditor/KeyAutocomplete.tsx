import type { AutocompleteContext, AutocompleteSuggestion } from './serverTypes'
import { Check, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import styles from './OverridesEditor.module.css'

interface KeyAutocompleteProps {
  /**
   * Текущее значение.
   */
  value: string
  /**
   * Обработчик изменения значения.
   */
  onChange: (value: string) => void
  /**
   * Контекст автодополнения с доступными ключами.
   */
  context: AutocompleteContext
  /**
   * Placeholder текст.
   */
  placeholder?: string
  /**
   * Показать категорию в выбранном значении.
   */
  showCategory?: boolean
}

/**
 * Компонент автодополнения для выбора ключей из ctx, serverData, serverVars.
 */
export function KeyAutocomplete({
  value,
  onChange,
  context,
  placeholder = 'Выберите ключ',
  showCategory = false,
}: KeyAutocompleteProps) {
  const [open, setOpen] = useState(false)

  const suggestions = buildSuggestions(context)
  const selectedSuggestion = suggestions.find(s => s.key === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={styles.autocompleteButton}
        >
          {selectedSuggestion
            ? (
                <span className={styles.selectedValue}>
                  {selectedSuggestion.label}
                  {showCategory && (
                    <Badge variant="outline" className={styles.categoryBadge}>
                      {selectedSuggestion.category}
                    </Badge>
                  )}
                </span>
              )
            : (
                <span className={styles.placeholder}>{placeholder}</span>
              )}
          <ChevronDown size={14} className={styles.chevron} />
        </Button>
      </PopoverTrigger>
      <PopoverContent className={styles.autocompleteContent} align="start">
        <Command>
          <CommandInput placeholder="Поиск ключа..." />
          <CommandList>
            <CommandEmpty>Ключи не найдены</CommandEmpty>
            {context.ctxKeys.length > 0 && (
              <CommandGroup heading="ctx (итерация)">
                {context.ctxKeys.map(key => (
                  <CommandItem
                    key={`ctx-${key}`}
                    value={key}
                    onSelect={(currentValue: string) => {
                      onChange(currentValue === value ? '' : currentValue)
                      setOpen(false)
                    }}
                  >
                    <Check
                      className={styles.checkIcon}
                      style={{ opacity: value === key ? 1 : 0 }}
                    />
                    <span className={styles.itemLabel}>{key}</span>
                    <Badge variant="secondary" className={styles.itemBadge}>
                      ctx
                    </Badge>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {context.serverDataKeys.length > 0 && (
              <CommandGroup heading="serverData">
                {context.serverDataKeys.map(key => (
                  <CommandItem
                    key={`data-${key}`}
                    value={key}
                    onSelect={(currentValue) => {
                      onChange(currentValue === value ? '' : currentValue)
                      setOpen(false)
                    }}
                  >
                    <Check
                      className={styles.checkIcon}
                      style={{ opacity: value === key ? 1 : 0 }}
                    />
                    <span className={styles.itemLabel}>{key}</span>
                    <Badge variant="secondary" className={styles.itemBadge}>
                      data
                    </Badge>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {context.serverVarsKeys.length > 0 && (
              <CommandGroup heading="serverVars">
                {context.serverVarsKeys.map(key => (
                  <CommandItem
                    key={`vars-${key}`}
                    value={key}
                    onSelect={(currentValue) => {
                      onChange(currentValue === value ? '' : currentValue)
                      setOpen(false)
                    }}
                  >
                    <Check
                      className={styles.checkIcon}
                      style={{ opacity: value === key ? 1 : 0 }}
                    />
                    <span className={styles.itemLabel}>{key}</span>
                    <Badge variant="secondary" className={styles.itemBadge}>
                      vars
                    </Badge>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

/**
 * Построение списка предложений из контекста.
 */
function buildSuggestions(context: AutocompleteContext): AutocompleteSuggestion[] {
  const suggestions: AutocompleteSuggestion[] = []

  context.ctxKeys.forEach((key) => {
    suggestions.push({
      key,
      label: key,
      category: 'ctx',
      description: 'Поле из текущего объекта итерации',
    })
  })

  context.serverDataKeys.forEach((key) => {
    suggestions.push({
      key,
      label: key,
      category: 'serverData',
      description: 'Данные от сервера',
    })
  })

  context.serverVarsKeys.forEach((key) => {
    suggestions.push({
      key,
      label: key,
      category: 'serverVars',
      description: 'Серверные переменные',
    })
  })

  return suggestions
}
