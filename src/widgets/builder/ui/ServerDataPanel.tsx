import type { JsonData } from 'json-edit-react'
import type { JsonValue } from '@/bdui/prerender'
import { JsonEditor } from 'json-edit-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area.tsx'
import styles from './Builder.module.css'

interface ServerDataPanelProps {
  /**
   * Текущие server data (mock payload).
   */
  serverData: Record<string, JsonValue>
  /**
   * Обработчик изменения server data.
   */
  onUpdate: (data: Record<string, JsonValue>) => void
}

/**
 * Панель для редактирования Server Data (Mock Payload).
 */
export function ServerDataPanel({ serverData, onUpdate }: ServerDataPanelProps) {
  return (
    <Card className={`${styles.panel} ${styles.panelFill}`}>
      <CardHeader>
        <CardTitle>Server Data (Mock Payload)</CardTitle>
        <CardDescription>
          Mock данные для @refs в prerender режиме.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3 min-h-0">
        <ScrollArea className="flex-1 min-h-0">
          <JsonEditor
            className="h-full"
            data={serverData}
            setData={(data: JsonData) => onUpdate(data as Record<string, JsonValue>)}
            rootFontSize={13}
          />
          <ScrollBar orientation="vertical" />
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
