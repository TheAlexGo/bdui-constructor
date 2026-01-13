import type { ComponentProps } from 'react'
import { prepareComponent } from '@ok/bdui-renderer'
import { Input } from '@/components/ui/input.tsx'

type InputProps = ComponentProps<typeof Input>
type InputNode = InputProps & {
  inputType?: InputProps['type']
}
type InputRendererProps = InputNode

export const InputRenderer = prepareComponent<InputNode, InputRendererProps>({
  component: ({ ...props }) => {
    return <Input {...props} />
  },
  adapter: {
    inputType: {
      key: 'type',
    },
  },
})
