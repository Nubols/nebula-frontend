import { cva } from 'class-variance-authority'

export const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap border border-transparent font-medium outline-none transition-[color,background-color,border-color,box-shadow,opacity] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] focus-visible:[outline:var(--focus-ring-width-strong)_solid_var(--focus-ring-color-strong)] focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-40',
  {
    variants: {
      variant: {
        primary: 'bg-[var(--color-control-primary)] text-[var(--color-control-on-primary)] hover:bg-[var(--color-control-primary-hover)]',
        secondary: 'bg-[var(--color-control-glass)] text-[var(--color-text-secondary)] backdrop-blur-[var(--blur-glass)] hover:bg-[var(--color-control-glass-hover)] hover:text-[var(--color-text-primary)]',
        recessed: 'bg-[var(--color-surface-recessed)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]',
        glass: 'bg-[var(--color-control-glass)] text-[var(--color-text-secondary)] backdrop-blur-[var(--blur-glass)] hover:bg-[var(--color-control-glass-hover)] hover:text-[var(--color-text-primary)]',
        ghost: 'text-[var(--color-text-muted)] hover:bg-[var(--legacy-white-06)] hover:text-[var(--color-text-primary)]',
        danger: 'bg-[var(--color-status-danger-surface-muted)] text-[var(--color-status-danger)] hover:bg-[var(--color-status-danger-surface)] hover:text-[var(--color-status-danger-strong)]',
      },
      size: {
        compact: 'h-[var(--control-height-xs)] px-2.5 text-xs',
        default: 'h-[var(--control-height-md)] px-3 text-xs',
        large: 'h-[var(--control-height-lg)] px-4 text-sm',
        hero: 'h-[var(--control-height-hero)] px-6 text-sm',
      },
      radius: {
        default: 'rounded-[var(--radius-surface)]',
        compact: 'rounded-[var(--radius-control)]',
        'marketing-pill': 'rounded-[var(--radius-pill)]',
      },
    },
    compoundVariants: [
      { size: 'compact', radius: 'default', className: 'rounded-[var(--radius-control)]' },
    ],
    defaultVariants: { variant: 'secondary', size: 'default', radius: 'default' },
  }
)

