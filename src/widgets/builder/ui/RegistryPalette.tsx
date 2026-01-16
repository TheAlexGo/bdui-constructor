import type { BuilderComponentType } from '@/entities/builder'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { builderComponentsRegistry } from '@/entities/builder'
import styles from './Builder.module.css'

interface RegistryPaletteProps {
  /**
   * Обработчик добавления нового компонента в дерево.
   */
  onAdd: (type: BuilderComponentType) => void
}

/**
 * Панель с доступными компонентами registry.
 */
export function RegistryPalette({ onAdd }: RegistryPaletteProps) {
  return (
    <Card className={styles.panel}>
      <CardHeader>
        <CardTitle>Палитра блоков</CardTitle>
        <CardDescription>Выберите компонент и добавьте его в дерево.</CardDescription>
      </CardHeader>
      <CardContent className={styles.panelContent}>
        {builderComponentsRegistry.map(component => (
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
      </CardContent>
    </Card>
  )
}
