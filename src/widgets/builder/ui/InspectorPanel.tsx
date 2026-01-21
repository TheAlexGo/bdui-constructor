import type { Var } from '@ok/bdui-renderer'
import type { BuilderMode } from '../model/types'
import type { BuilderEntry, BuilderNode } from '@/entities/builder'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator.tsx'
import { builderComponentsByType, findNodeById, isTemplateRef, resolveBuilderPropKey } from '@/entities/builder'
import styles from './Builder.module.css'
import { PropField } from './PropField'

interface InspectorPanelProps {
  /**
   * Корневой узел дерева.
   */
  root: BuilderNode
  /**
   * Идентификатор выбранного элемента.
   */
  selectedId: string
  /**
   * Коллбек для обновления свойств узла.
   */
  onUpdate: (nodeId: string, nextValues: Record<string, unknown>) => void
  /**
   * Выбранный entry для редактирования переменных.
   */
  entry: BuilderEntry | null
  /**
   * Индекс выбранного entry.
   */
  entryIndex: number | null
  /**
   * Коллбек для обновления entry.
   */
  onUpdateEntry: (entryIndex: number, nextEntry: BuilderEntry) => void
  /**
   * Список доступных шаблонов.
   */
  templates: string[]
  /**
   * Список запрещённых шаблонов для TemplateRef.
   */
  bannedTemplates: string[]
  /**
   * Текущий режим редактирования.
   */
  mode: BuilderMode
  /**
   * Что редактируется в инспекторе.
   */
  target: 'node' | 'entry'
  /**
   * Обновляет TemplateRef в дереве.
   */
  onUpdateTemplateRef?: (nodeId: string, nextTemplateName: string) => void
  /**
   * Переменные, доступные в шаблонах.
   */
  variables?: Record<string, Var>
}

/**
 * Инспектор свойств выбранного элемента.
 */
export function InspectorPanel({
  root,
  selectedId,
  onUpdate,
  entry,
  entryIndex,
  onUpdateEntry,
  templates,
  bannedTemplates,
  mode,
  target,
  onUpdateTemplateRef,
  variables = {},
}: InspectorPanelProps) {
  const isEntrySettings = mode === 'entry' && target === 'entry'

  if (isEntrySettings) {
    const allowedEntryTemplates = entry
      ? templates.filter(template => (
          template === entry.template_name || !bannedTemplates.includes(template)
        ))
      : templates

    return (
      <Card className={`${styles.panel} ${styles.panelFill}`}>
        <CardHeader>
          <CardTitle>Настройки entry</CardTitle>
          <CardDescription>Измените параметры выбранного entry.</CardDescription>
        </CardHeader>
        <CardContent className={`${styles.panelContent} ${styles.panelContentFill}`}>
          <ScrollArea className={styles.panelScroll}>
            {entry && entryIndex !== null
              ? (
                  <div className={styles.propList}>
                    <div className={styles.entriesField}>
                      <div className={styles.entriesLabel}>
                        Entry
                        {' '}
                        {entryIndex + 1}
                      </div>
                    </div>
                    <div className={styles.entriesField}>
                      <label className={styles.entriesLabel} htmlFor="entry-template">
                        Шаблон
                      </label>
                      <Select
                        value={entry.template_name}
                        onValueChange={(value) => {
                          onUpdateEntry(entryIndex, {
                            ...entry,
                            template_name: value,
                          })
                        }}
                      >
                        <SelectTrigger id="entry-template">
                          <SelectValue placeholder="Выберите шаблон" />
                        </SelectTrigger>
                        <SelectContent>
                          {allowedEntryTemplates.map(template => (
                            <SelectItem key={template} value={template}>
                              {template}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )
              : (
                  <div className={styles.inspectorHint}>
                    Выберите entry в панели «Entries», чтобы редактировать параметры.
                  </div>
                )}
          </ScrollArea>
        </CardContent>
      </Card>
    )
  }

  const selected = findNodeById(root, selectedId)?.node

  if (!selected) {
    return (
      <Card className={`${styles.panel} ${styles.panelFill}`}>
        <CardHeader>
          <CardTitle>Настройки</CardTitle>
          <CardDescription>Выберите элемент, чтобы редактировать его свойства.</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (isTemplateRef(selected)) {
    if (!onUpdateTemplateRef) {
      return (
        <Card className={`${styles.panel} ${styles.panelFill}`}>
          <CardHeader>
            <CardTitle>Настройки шаблона</CardTitle>
            <CardDescription>Редактирование TemplateRef доступно только в режиме структуры.</CardDescription>
          </CardHeader>
        </Card>
      )
    }

    const allowedTemplates = templates.filter(template => (
      template === selected.template_name || !bannedTemplates.includes(template)
    ))

    return (
      <Card className={`${styles.panel} ${styles.panelFill}`}>
        <CardHeader>
          <CardTitle>Настройки шаблона</CardTitle>
          <CardDescription>Выберите шаблон и управляйте overrides инстанса.</CardDescription>
        </CardHeader>
        <CardContent className={`${styles.panelContent} ${styles.panelContentFill}`}>
          <ScrollArea className={styles.panelScroll}>
            <div className={styles.propList}>
              <div className={styles.entriesField}>
                <label className={styles.entriesLabel} htmlFor="node-template">
                  Шаблон
                </label>
                <Select
                  value={selected.template_name}
                  onValueChange={(value) => {
                    if (selected.id) {
                      onUpdateTemplateRef(selected.id, value)
                    }
                  }}
                >
                  <SelectTrigger id="node-template">
                    <SelectValue placeholder="Выберите шаблон" />
                  </SelectTrigger>
                  <SelectContent>
                    {allowedTemplates.map(template => (
                      <SelectItem key={template} value={template}>
                        {template}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {allowedTemplates.length === 0 && (
                <div className={styles.inspectorHint}>
                  Нет доступных шаблонов для выбора. Проверьте ограничения текущего контекста.
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    )
  }

  const meta = builderComponentsByType[selected.type]

  if (!meta) {
    return (
      <Card className={`${styles.panel} ${styles.panelFill}`}>
        <CardHeader>
          <CardTitle>Настройки</CardTitle>
          <CardDescription>Для выбранного элемента нет описания в registry.</CardDescription>
        </CardHeader>
        <CardContent className={`${styles.panelContent} ${styles.panelContentFill}`}>
          <ScrollArea className={styles.panelScroll}>
            <div className={styles.inspectorHeader}>
              <div className={styles.inspectorTitle}>Неизвестный компонент</div>
              <div className={styles.inspectorSubtitle}>
                ID:
                {selected.id}
              </div>
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={`${styles.panel} ${styles.panelFill}`}>
      <CardHeader>
        <CardTitle>Настройки</CardTitle>
        <CardDescription>{meta.description}</CardDescription>
      </CardHeader>
      <CardContent className={`${styles.panelContent} ${styles.panelContentFill}`}>
        <ScrollArea className={styles.panelScroll}>
          <div className={styles.inspectorHeader}>
            <div className={styles.inspectorTitle}>{meta.title}</div>
            <div className={styles.inspectorSubtitle}>
              ID:
              {selected.id}
            </div>
          </div>
          <Separator className="my-4" />
          {mode === 'entry' && !entry
            ? (
                <div className={styles.inspectorHint}>
                  Выберите entry в панели «Entries», чтобы редактировать значения.
                </div>
              )
            : (
                <div className={styles.propList}>
                  {meta.props.map((prop) => {
                    const resolvedKey = resolveBuilderPropKey(prop.key, selected)
                    return (
                      <PropField
                        key={`${selected.id}-${prop.key}`}
                        schema={prop}
                        value={selected[resolvedKey]}
                        onChange={(_, value) => onUpdate(selected.id, { [resolvedKey]: value })}
                        variables={variables}
                      />
                    )
                  })}
                </div>
              )}
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
