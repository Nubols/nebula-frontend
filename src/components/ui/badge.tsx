import type { VariantProps } from 'class-variance-authority'
import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '#nubols/lib/utils'
import { badgeVariants, statusDotVariants } from './badge-variants'

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { className, tone, size, ...props },
  ref,
) {
  return <span ref={ref} className={cn(badgeVariants({ tone, size }), className)} {...props} />
})

export interface StatusDotProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof statusDotVariants> {}

export const StatusDot = forwardRef<HTMLSpanElement, StatusDotProps>(function StatusDot(
  { className, tone = 'neutral', ...props },
  ref,
) {
  return <span ref={ref} aria-hidden="true" className={cn(statusDotVariants({ tone }), className)} {...props} />
})

export interface StatusBadgeProps extends BadgeProps {
  showDot?: boolean
}

export const StatusBadge = forwardRef<HTMLSpanElement, StatusBadgeProps>(function StatusBadge(
  { children, showDot = true, tone = 'neutral', ...props },
  ref,
) {
  return (
    <Badge ref={ref} tone={tone} {...props}>
      {showDot && <StatusDot tone={tone} />}
      {children}
    </Badge>
  )
})
