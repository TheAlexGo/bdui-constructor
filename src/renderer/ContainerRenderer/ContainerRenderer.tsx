import { prepareComponent } from '@ok/bdui-renderer'

export const ContainerRenderer = prepareComponent({
  component: ({ children }) => children,
  adapter: {
    isContainer: true,
  },
})
