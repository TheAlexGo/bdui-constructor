import type { ComponentProps } from 'react'
import { prepareComponent } from '@ok/bdui-renderer'
import { Button } from '@/components/ui/button'

type ButtonNode = ComponentProps<typeof Button> & {
  label: string
}
type ButtonRendererProps = ButtonNode

export const ButtonRenderer = prepareComponent<ButtonNode, ButtonRendererProps>({
  component: ({ label, ...props }) => (
    <Button className="w-full" {...props}>{label}</Button>
  ),
})
