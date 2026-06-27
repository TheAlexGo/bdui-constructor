import * as CollapsiblePrimitive from '@radix-ui/react-collapsible'
import * as React from 'react'
import { cn } from '@/lib/utils'

const Collapsible = CollapsiblePrimitive.Root

function CollapsibleTrigger({
  ref,
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof CollapsiblePrimitive.Trigger> & {
  ref?: React.RefObject<React.ElementRef<typeof CollapsiblePrimitive.Trigger> | null>
}) {
  return (
    <CollapsiblePrimitive.Trigger
      ref={ref}
      className={cn(className)}
      {...props}
    />
  )
}

CollapsibleTrigger.displayName = CollapsiblePrimitive.Trigger.displayName

function CollapsibleContent({
  ref,
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof CollapsiblePrimitive.Content> & {
  ref?: React.RefObject<React.ElementRef<typeof CollapsiblePrimitive.Content> | null>
}) {
  return (
    <CollapsiblePrimitive.Content
      ref={ref}
      className={cn(className)}
      {...props}
    />
  )
}

CollapsibleContent.displayName = CollapsiblePrimitive.Content.displayName

export { Collapsible, CollapsibleContent, CollapsibleTrigger }
