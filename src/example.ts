import type { BduiComponentProps } from '@ok/bdui-renderer'
import { ActionsRegistry } from '@ok/bdui-renderer'
import { componentsRegistry } from '@/renderer'

const actionsRegistry = new ActionsRegistry()

export const tree: BduiComponentProps = {
  componentsRegistry,
  actionsRegistry,
  variables: {},
  templates: {
    root: {
      type: 'container',
      orientation: 'vertical',
      spacing: 24,
      items: [
        {
          type: 'input',
          inputType: 'email',
          placeholder: 'Email',
        },
        {
          type: 'button',
          label: 'Hello',
          width: {
            type: 'floating',
          },
        },
      ],
    },
  },
  entries: [
    {
      template_name: 'root',
    },
  ],
}
