import { describe, expect, test } from 'bun:test'
import { buttonVariants } from '../src/lib/buttonVariants'

describe('button variants', () => {
  test('exposes every canonical treatment', () => {
    expect(buttonVariants({ variant: 'primary' })).toContain('--color-control-primary')
    expect(buttonVariants({ variant: 'secondary' })).toContain('--color-control-glass')
    expect(buttonVariants({ variant: 'glass' })).toContain('--color-control-glass')
    expect(buttonVariants({ variant: 'ghost' })).toContain('--color-text-muted')
    expect(buttonVariants({ variant: 'danger' })).toContain('--color-status-danger')
  })

  test('exposes the complete size scale', () => {
    expect(buttonVariants({ size: 'compact' })).toContain('--control-height-xs')
    expect(buttonVariants({ size: 'default' })).toContain('--control-height-md')
    expect(buttonVariants({ size: 'large' })).toContain('--control-height-lg')
    expect(buttonVariants({ size: 'hero' })).toContain('--control-height-hero')
  })

  test('keeps the pill radius an explicit marketing exception', () => {
    expect(buttonVariants({ radius: 'marketing-pill' })).toContain('--radius-pill')
    expect(buttonVariants()).toContain('--radius-surface')
  })

  test('keeps keyboard focus visible', () => {
    const classes = buttonVariants()
    expect(classes).toContain('--focus-ring-width-strong')
    expect(classes).toContain('--focus-ring-color-strong')
  })
})
