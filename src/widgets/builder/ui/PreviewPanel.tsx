import type { ReactNode } from 'react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import styles from './Builder.module.css'

interface PreviewPanelProps {
  /**
   * Контент превью, обычно BDUIRenderer.
   */
  children: ReactNode
}

/**
 * Панель для предпросмотра собранного интерфейса.
 */
export function PreviewPanel({ children }: PreviewPanelProps) {
  return (
    <Card className={`${styles.previewPanel} ${styles.panelFill}`}>
      <CardHeader>
        <CardTitle>Превью</CardTitle>
        <CardDescription>Результат рендера дерева через BDUI.</CardDescription>
      </CardHeader>
      <CardContent className={`${styles.previewContent} ${styles.panelContentFill}`}>
        <div className={styles.previewFrame}>
          {children}
        </div>
      </CardContent>
    </Card>
  )
}
