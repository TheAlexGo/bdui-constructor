import { ComponentsRegistry } from '@ok/bdui-renderer'
import { BadgeRenderer } from '@/renderer/BadgeRenderer/BadgeRenderer.tsx'
import { ButtonRenderer } from '@/renderer/ButtonRenderer/ButtonRenderer.tsx'
import { InputRenderer } from '@/renderer/InputRenderer/InputRenderer.tsx'
import { ContainerRenderer } from './ContainerRenderer/ContainerRenderer.tsx'

export const componentsRegistry = new ComponentsRegistry()

componentsRegistry.register('container', ContainerRenderer.component, ContainerRenderer.adapter)
componentsRegistry.register('button', ButtonRenderer.component, ButtonRenderer.adapter)
componentsRegistry.register('input', InputRenderer.component, InputRenderer.adapter)
componentsRegistry.register('badge', BadgeRenderer.component, BadgeRenderer.adapter)
