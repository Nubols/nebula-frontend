import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronRight } from 'lucide-react'
import { cn } from '#nubols/lib/utils'
import { floatingSurfaceVariants } from './floating-variants'

export interface HoverMenuItem {
  label: string
  icon?: ReactNode
  /** Runs on click. An item with a panel and onSelect shows the panel on
   *  hover and selects on click; without onSelect, click opens the flyout. */
  onSelect?: () => void
  /** The current choice: marked with a check. */
  active?: boolean
  disabled?: boolean
  tone?: 'default' | 'danger'
  /** Shown to the right on hover: more items… */
  submenu?: HoverMenuItem[]
  /** …or any content, such as usage bars. */
  panel?: ReactNode
  /** Right-aligned hint: a version, a shortcut. */
  detail?: ReactNode
  /** Draws a divider above this item. */
  separated?: boolean
}

const CLOSE_DELAY_MS = 180

/**
 * A menu whose items can open a flyout to the right on hover or click, like
 * desktop app menus. Flyouts can nest. `onDone` runs after an action so the
 * owner can close the whole menu.
 */
export function HoverMenu({ items, onDone, className, flyoutAlign = 'top' }: {
  items: HoverMenuItem[]
  onDone: () => void
  className?: string
  /** 'bottom' lines a flyout's bottom up with its item, for menus that open upward. */
  flyoutAlign?: 'top' | 'bottom'
}) {
  const [open, setOpen] = useState<number | null>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(closeTimer.current), [])
  const show = (index: number | null) => { clearTimeout(closeTimer.current); setOpen(index) }
  const hideSoon = () => {
    clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => setOpen(null), CLOSE_DELAY_MS)
  }

  return (
    <div role="menu" className={cn('flex flex-col', className)} onPointerLeave={hideSoon}>
      {items.map((item, index) => {
        const flyout = Boolean(item.submenu?.length || item.panel)
        const expanded = open === index
        return (
          <div key={item.label} className="relative" onPointerEnter={() => (flyout ? show(index) : show(null))}>
            {item.separated && <div role="separator" className="mx-1 my-1 h-px bg-[var(--color-border-subtle)]" />}
            <button
              type="button"
              role="menuitem"
              aria-haspopup={flyout ? 'menu' : undefined}
              aria-expanded={flyout ? expanded : undefined}
              disabled={item.disabled}
              onClick={() => {
                if (flyout && !item.onSelect) { show(expanded ? null : index); return }
                item.onSelect?.()
                onDone()
              }}
              onKeyDown={event => {
                if (flyout && event.key === 'ArrowRight') { event.preventDefault(); show(index) }
                if (event.key === 'ArrowLeft' || event.key === 'Escape') { if (expanded) { event.stopPropagation(); show(null) } }
              }}
              className={cn(
                'flex h-8 w-full items-center gap-2 rounded-[var(--radius-control)] px-2 text-left text-[12px] outline-none transition-colors disabled:pointer-events-none disabled:text-[var(--color-text-disabled)]',
                item.tone === 'danger'
                  ? 'text-[var(--color-status-danger)] hover:bg-[var(--color-status-danger-surface-muted)] hover:text-[var(--color-status-danger-strong)]'
                  : cn(
                    'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-menu-hover)] hover:text-[var(--color-text-primary)] focus-visible:bg-[var(--color-surface-menu-hover)]',
                    expanded && 'bg-[var(--color-surface-menu-hover)] text-[var(--color-text-primary)]',
                  ),
              )}
            >
              {item.icon && <span className="flex size-5 shrink-0 items-center justify-center text-[var(--color-text-muted)]">{item.icon}</span>}
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.detail && <span className="shrink-0 text-[11px] text-[var(--color-text-disabled)]">{item.detail}</span>}
              {item.active && <Check size={13} aria-label="Current" className="shrink-0 text-[var(--color-text-secondary)]" />}
              {flyout && <ChevronRight size={13} className="shrink-0 text-[var(--color-text-disabled)]" />}
            </button>
            {flyout && expanded && (
              <Flyout align={flyoutAlign} onPointerEnter={() => show(index)}>
                {item.panel ?? <HoverMenu items={item.submenu ?? []} onDone={onDone} flyoutAlign={flyoutAlign} />}
              </Flyout>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** Opens to the right of its item, or to the left when the window has no room. */
function Flyout({ align, onPointerEnter, children }: { align: 'top' | 'bottom'; onPointerEnter: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [side, setSide] = useState<'right' | 'left'>('right')
  useLayoutEffect(() => {
    const box = ref.current?.getBoundingClientRect()
    if (box && box.right > window.innerWidth - 8) setSide('left')
  }, [])
  return (
    <div
      ref={ref}
      className={cn(
        floatingSurfaceVariants({ kind: 'popover' }), 'absolute w-max min-w-48 max-w-80',
        side === 'right' ? 'left-full ml-2' : 'right-full mr-2',
        align === 'bottom' ? 'bottom-0' : 'top-0',
      )}
      onPointerEnter={onPointerEnter}
    >
      {children}
    </div>
  )
}
