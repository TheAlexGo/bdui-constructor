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
          id: 'input',
          type: 'input',
        },
        {
          id: 'button',
          type: 'button',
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
      input: {
        inputType: 'email',
        placeholder: 'Email',
      },
      button: {
        label: 'Hello',
      },
    },
  ],
}
