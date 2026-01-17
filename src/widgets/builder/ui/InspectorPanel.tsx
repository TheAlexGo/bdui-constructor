import type { BuilderNode } from '@/entities/builder'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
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
}

/**
 * Инспектор свойств выбранного элемента.
 */
export function InspectorPanel({ root, selectedId, onUpdate }: InspectorPanelProps) {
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
          <div className={styles.propList}>
            {meta.props.map(prop => (
              <PropField
                key={prop.key}
                schema={prop}
                value={selected[prop.key]}
                onChange={(key, value) => onUpdate(selected.id, { [key]: value })}
              />
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
