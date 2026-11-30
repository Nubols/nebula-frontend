import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { Checkbox, Field, FormMessage, Input, Textarea } from '../../src/components/ui/form'
import { fieldControlVariants, formMessageVariants } from '../../src/components/ui/form-variants'

describe('form primitives', () => {
  test('uses the shared optional border treatment for translucent fields', () => {
    const classes = fieldControlVariants()

    expect(classes).toContain('ui-border-control')
    expect(classes).toContain('bg-[var(--color-surface-field)]')
    expect(classes).toContain('focus:bg-[var(--color-surface-field-focus)]')
  })

  test('associates top labels, descriptions, and errors with controls', () => {
    const markup = renderToStaticMarkup(
      <Field label="Name" controlId="agent-name" description="Used in sessions" error="Name is required">
        <Input />
      </Field>,
    )

    expect(markup).toContain('for="agent-name"')
    expect(markup).toContain('id="agent-name"')
    expect(markup).toContain('aria-describedby="agent-name-description agent-name-error"')
    expect(markup).toContain('aria-invalid="true"')
  })

  test('renders textarea and checkbox semantics with control borders', () => {
    const textarea = renderToStaticMarkup(<Field label="Instructions"><Textarea /></Field>)
    const checkbox = renderToStaticMarkup(<Checkbox label="Automatically summarize" description="Runs near the context limit" />)

    expect(textarea).toContain('<textarea')
    expect(textarea).toContain('ui-border-control')
    expect(checkbox).toContain('type="checkbox"')
    expect(checkbox).toContain('Automatically summarize')
    expect(checkbox).toContain('peer-checked:bg-[var(--color-surface-selected)]')
    expect(checkbox).toContain('border-[var(--color-border-strong)]')
  })

  test('supports field-level configuration toggles', () => {
    const checkbox = renderToStaticMarkup(<Checkbox appearance="field" label="Use all workspace skills automatically" />)

    expect(checkbox).toContain('h-[var(--control-height-field)]')
    expect(checkbox).toContain('bg-[var(--color-surface-field)]')
    expect(checkbox).toContain('rounded-[var(--radius-control)]')
  })

  test('supports inline and surfaced feedback', () => {
    expect(formMessageVariants({ tone: 'danger' })).toContain('text-[var(--color-status-danger)]')
    expect(renderToStaticMarkup(<FormMessage tone="success" appearance="surface">Saved</FormMessage>)).toContain('bg-[var(--color-status-success-surface)]')
  })
})
