import type { BuilderSerializedTree } from '@/entities/builder'
import { useCallback, useState } from 'react'

/**
 * Состояние и действия для копирования JSON в буфер обмена.
 */
export function useClipboardJson() {
  const [copyError, setCopyError] = useState('')

  const handleCopyTree = useCallback(async (serializedTree: BuilderSerializedTree) => {
    const json = JSON.stringify(serializedTree, null, 2)
    setCopyError('')
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(json)
        return
      }

      const textarea = document.createElement('textarea')
      textarea.value = json
      textarea.setAttribute('readonly', 'true')
      textarea.style.position = 'absolute'
      textarea.style.left = '-9999px'
      document.body.appendChild(textarea)
      textarea.select()
      const isCopied = document.execCommand('copy')
      textarea.remove()
      if (!isCopied) {
        throw new Error('Copy command failed')
      }
    }
    catch {
      console.error('Не удалось скопировать JSON в буфер обмена')
      setCopyError('Не удалось скопировать JSON. Проверьте разрешения браузера.')
    }
  }, [])

  return {
    copyError,
    handleCopyTree,
  }
}
