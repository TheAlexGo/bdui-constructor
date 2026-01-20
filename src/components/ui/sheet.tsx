import * as SheetPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import * as React from 'react'

import { cn } from '@/lib/utils'

/**
 * Обертка для Sheet, построенная на Dialog.
 */
const Sheet = SheetPrimitive.Root

/**
 * Триггер открытия Sheet.
 */
const SheetTrigger = SheetPrimitive.Trigger

/**
 * Кнопка закрытия Sheet.
 */
const SheetClose = SheetPrimitive.Close

/**
 * Корневой портал для Sheet.
 */
const SheetPortal = SheetPrimitive.Portal

/**
 * Полупрозрачный оверлей под Sheet.
 */
function SheetOverlay({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      className={cn(
        'fixed inset-0 z-50 bg-black/40 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
        className,
      )}
      {...props}
    />
  )
}

/**
 * Контент панели Sheet.
 */
function SheetContent({
  side = 'right',
  className,
  children,
  closeLabel = 'Close',
  ...props
}: React.ComponentPropsWithoutRef<typeof SheetPrimitive.Content> & {
  /**
   * Сторона появления панели.
   */
  side?: 'top' | 'bottom' | 'left' | 'right'
  /**
   * Озвучиваемая подпись для кнопки закрытия.
   */
  closeLabel?: string
}) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        className={cn(
          'fixed z-50 flex h-full flex-col gap-4 bg-background p-6 shadow-lg transition ease-in-out data-[state=open]:animate-in data-[state=closed]:animate-out',
          side === 'right'
            ? 'inset-y-0 right-0 w-[380px] border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right'
            : side === 'left'
              ? 'inset-y-0 left-0 w-[380px] border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left'
              : side === 'top'
                ? 'inset-x-0 top-0 h-auto border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top'
                : 'inset-x-0 bottom-0 h-auto border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom',
          className,
        )}
        {...props}
      >
        {children}
        <SheetClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50">
          <X className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">{closeLabel}</span>
        </SheetClose>
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

/**
 * Заголовок Sheet.
 */
function SheetHeader({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'div'>) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)} {...props} />
  )
}

/**
 * Подвал Sheet.
 */
function SheetFooter({
  className,
  ...props
}: React.ComponentPropsWithoutRef<'div'>) {
  return (
    <div className={cn('flex flex-col-reverse sm:flex-row sm:justify-end sm:gap-2', className)} {...props} />
  )
}

/**
 * Заголовок Sheet.
 */
function SheetTitle({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      className={cn('text-lg font-semibold', className)}
      {...props}
    />
  )
}

/**
 * Описание Sheet.
 */
function SheetDescription({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetOverlay,
  SheetPortal,
  SheetTitle,
  SheetTrigger,
}
