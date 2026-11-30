import { Slot } from '@radix-ui/react-slot'
import { type VariantProps } from 'class-variance-authority'
import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { cn } from '#nebula/lib/utils'

import { buttonVariants } from '#nebula/lib/buttonVariants'

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, radius, asChild = false, type, ...props },
  ref,
) {
  const Comp = asChild ? Slot : 'button'
  return <Comp ref={ref} type={asChild ? undefined : (type ?? 'button')} className={cn(buttonVariants({ variant, size, radius }), className)} {...props} />
})

export interface LinkButtonProps
  extends AnchorHTMLAttributes<HTMLAnchorElement>,
    VariantProps<typeof buttonVariants> {
  disabled?: boolean
}

export const LinkButton = forwardRef<HTMLAnchorElement, LinkButtonProps>(function LinkButton(
  { className, variant, size, radius, disabled = false, onClick, tabIndex, ...props },
  ref,
) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (disabled) {
      event.preventDefault()
      return
    }
    onClick?.(event)
  }

  return <a
    ref={ref}
    aria-disabled={disabled || undefined}
    tabIndex={disabled ? -1 : tabIndex}
    className={cn(buttonVariants({ variant, size, radius }), disabled && 'pointer-events-none opacity-40', className)}
    onClick={handleClick}
    {...props}
  />
})

type IconButtonSize = 'compact' | 'default' | 'large'

export interface IconButtonProps extends Omit<ButtonProps, 'aria-label' | 'children' | 'size'> {
  label: string
  children: ReactNode
  size?: IconButtonSize
}

const iconButtonSize: Record<IconButtonSize, string> = {
  compact: 'w-[var(--control-height-xs)] px-0',
  default: 'w-[var(--control-height-md)] px-0',
  large: 'w-[var(--control-height-lg)] px-0',
}

export const mobileSidebarToggleButtonClassName =
  'h-9 w-9 border-0 bg-[var(--color-surface-sidebar)] text-[var(--color-text-primary)] shadow-[var(--shadow-surface)] backdrop-blur-md hover:bg-[var(--color-surface-hover)]'

export const desktopSidebarExpandButtonClassName =
  'h-9 w-9 border-0 text-[var(--color-text-muted)] hover:!bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]'

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { className, label, size = 'default', ...props },
  ref,
) {
  return <Button ref={ref} aria-label={label} size={size} className={cn(iconButtonSize[size], className)} {...props} />
})
