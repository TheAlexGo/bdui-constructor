import type { ChangeEvent } from 'react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import styles from './Builder.module.css'

interface LoadDialogProps {
  /**
   * Управление состоянием открытия диалога.
   */
  open: boolean
  /**
   * Коллбек смены состояния открытия.
   */
  onOpenChange: (open: boolean) => void
  /**
   * Коллбек загрузки JSON-строки.
   */
  onLoad: (rawJson: string) => void
  /**
   * Текст ошибки загрузки, если есть.
   */
  errorMessage: string
}

/**
 * Модальное окно для загрузки JSON через текст или файл.
 */
export function LoadDialog({ open, onOpenChange, onLoad, errorMessage }: LoadDialogProps) {
  const [tab, setTab] = useState<'text' | 'file'>('text')
  const [textValue, setTextValue] = useState('')
  const [fileName, setFileName] = useState('')
  const [fileError, setFileError] = useState('')
  const textPlaceholder = `{\n  \"templates\": {\n    \"root\": { ... }\n  },\n  \"entries\": [{ \"template_name\": \"root\" }],\n  \"variables\": {}\n}`

  /**
   * Синхронизирует закрытие диалога с очисткой локального состояния.
   */
  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen)
    if (!nextOpen) {
      setTab('text')
      setTextValue('')
      setFileName('')
      setFileError('')
    }
  }

  /**
   * Читает содержимое файла и переносит его в текстовое поле.
   */
  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }

    setFileError('')
    try {
      const text = await file.text()
      setTextValue(text)
      setFileName(file.name)
    }
    catch {
      setFileError('Не удалось прочитать файл. Попробуйте выбрать другой файл.')
    }
    finally {
      event.currentTarget.value = ''
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Загрузка JSON</DialogTitle>
          <DialogDescription>
            Вставьте JSON вручную или загрузите файл с описанием дерева.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(value: string) => setTab(value as 'text' | 'file')}>
          <TabsList className={styles.tabsList}>
            <TabsTrigger value="text">Вставить JSON</TabsTrigger>
            <TabsTrigger value="file">Загрузить файл</TabsTrigger>
          </TabsList>
          <TabsContent value="text">
            <Textarea
              className={styles.loadTextarea}
              placeholder={textPlaceholder}
              value={textValue}
              onChange={event => setTextValue(event.target.value)}
            />
          </TabsContent>
          <TabsContent value="file">
            <div className={styles.fileInputBlock}>
              <Input type="file" accept="application/json" onChange={handleFileChange} />
              <p className={styles.fileName}>{fileName ? `Файл: ${fileName}` : 'Файл не выбран'}</p>
              {fileError && <p className={styles.errorText}>{fileError}</p>}
              <Textarea
                className={styles.loadTextarea}
                placeholder="Содержимое файла будет показано здесь"
                value={textValue}
                onChange={event => setTextValue(event.target.value)}
              />
            </div>
          </TabsContent>
        </Tabs>

        {errorMessage && <p className={styles.errorText}>{errorMessage}</p>}

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => handleOpenChange(false)}>
            Отмена
          </Button>
          <Button type="button" onClick={() => onLoad(textValue)}>
            Загрузить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
