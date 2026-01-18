import type { BuilderEntry, BuilderNode } from '@/entities/builder'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator.tsx'
import { builderComponentsByType, findNodeById } from '@/entities/builder'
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
   * Текущий режим редактирования.
   */
  mode: 'template' | 'entry'
  /**
   * Что редактируется в инспекторе.
   */
  target: 'node' | 'entry'
  /**
   * Имя шаблона, в котором находится выбранный узел.
   */
  activeTemplateName: string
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
  mode,
  target,
  activeTemplateName,
}: InspectorPanelProps) {
  const isEntrySettings = mode === 'entry' && target === 'entry'

  if (isEntrySettings) {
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
                          {templates.map(template => (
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

  const entryValues = entry && entry[selected.id] && typeof entry[selected.id] === 'object' && !Array.isArray(entry[selected.id])
    ? entry[selected.id] as Record<string, unknown>
    : null
  const isTemplateNode = selected.type === 'template'
  const templateOptions = templates.map(template => ({
    value: template,
    label: template,
    description: '',
    disabled: mode === 'template' && template === activeTemplateName,
  }))
  const propSchemas = isTemplateNode
    ? meta.props.map(prop => (prop.key === 'template_name'
        ? { ...prop, options: templateOptions }
        : prop))
    : meta.props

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
          {mode === 'template'
            ? (
                <div className={styles.propList}>
                  {propSchemas.map(prop => (
                    <PropField
                      key={prop.key}
                      schema={prop}
                      value={selected[prop.key]}
                      onChange={(key, value) => onUpdate(selected.id, { [key]: value })}
                    />
                  ))}
                </div>
              )
            : (
                entry && entryIndex !== null
                  ? (
                      isTemplateNode
                        ? (
                            <div className={styles.propList}>
                              {propSchemas.map(prop => (
                                <PropField
                                  key={prop.key}
                                  schema={prop}
                                  value={selected[prop.key]}
                                  onChange={(key, value) => onUpdate(selected.id, { [key]: value })}
                                />
                              ))}
                            </div>
                          )
                        : (
                            <div className={styles.propList}>
                              {propSchemas.map(prop => (
                                <PropField
                                  key={prop.key}
                                  schema={prop}
                                  value={entryValues?.[prop.key] ?? selected[prop.key]}
                                  onChange={(key, value) => {
                                    const nextEntryValues = {
                                      ...(entryValues ?? {}),
                                      [key]: value,
                                    }
                                    onUpdateEntry(entryIndex, {
                                      ...entry,
                                      [selected.id]: nextEntryValues,
                                    })
                                  }}
                                />
                              ))}
                            </div>
                          )
                    )
                  : (
                      <div className={styles.inspectorHint}>
                        Выберите entry в панели «Entries», чтобы редактировать значения.
                      </div>
                    )
              )}
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
