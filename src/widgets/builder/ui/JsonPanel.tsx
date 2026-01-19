import type { BuilderSerializedTree } from '@/entities/builder'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import styles from './Builder.module.css'

interface JsonPanelProps {
  /**
   * Сериализованное дерево для отображения.
   */
  serializedTree: BuilderSerializedTree
  /**
   * Коллбек копирования в буфер обмена.
   */
  onCopy: () => void
  /**
   * Коллбек открытия модального окна загрузки.
   */
  onOpenLoad: () => void
  /**
   * Сообщение об ошибке копирования.
   */
  copyError: string
}

/**
 * Панель отображения JSON-дерева с действиями копирования и загрузки.
 */
export function JsonPanel({ serializedTree, onCopy, onOpenLoad, copyError }: JsonPanelProps) {
  const jsonValue = JSON.stringify(serializedTree, null, 2)

  return (
    <Card className={`${styles.panel} ${styles.panelFill}`}>
      <CardHeader>
        <CardTitle>JSON-дерево</CardTitle>
        <CardDescription>Скопируйте или загрузите собственный JSON.</CardDescription>
      </CardHeader>
      <CardContent className={`${styles.panelContent} ${styles.panelContentFill}`}>
        <div className={styles.jsonActions}>
          <Button type="button" onClick={onCopy}>Скопировать</Button>
          <Button type="button" variant="secondary" onClick={onOpenLoad}>
            Загрузить
          </Button>
        </div>
        {copyError && <p className={styles.errorText}>{copyError}</p>}
        <Textarea className={styles.jsonTextarea} value={jsonValue} readOnly aria-label="JSON-дерево" />
      </CardContent>
    </Card>
  )
}
