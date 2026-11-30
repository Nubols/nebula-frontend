import { describe, expect, test } from 'bun:test'
import { surfaceVariants } from '../../src/components/ui/surface-variants'

describe('surfaceVariants', () => {
  test('uses semantic defaults', () => {
    const classes = surfaceVariants()

    expect(classes).toContain('bg-[var(--color-surface-panel)]')
    expect(classes).toContain('p-4')
    expect(classes).toContain('rounded-[var(--radius-surface)]')
  })

  test('provides one reusable subtle glass treatment', () => {
    const classes = surfaceVariants({ variant: 'glass-subtle', density: 'compact' })

    expect(classes).toContain('bg-[var(--color-surface-glass-subtle)]')
    expect(classes).toContain('backdrop-blur-[var(--blur-subtle)]')
    expect(classes).toContain('p-3')
  })

  test('adds keyboard behavior only to selectable surfaces', () => {
    const selectable = surfaceVariants({ interaction: 'selectable', selected: true })
    const staticSurface = surfaceVariants({ interaction: 'static' })

    expect(selectable).toContain('cursor-pointer')
    expect(selectable).toContain('focus-visible:')
    expect(selectable).toContain('bg-[var(--color-surface-selected)]')
    expect(staticSurface).not.toContain('cursor-pointer')
  })
})
