import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { DiffCodeContent } from '../../src/components/ui/DiffCodeContent'

test('Review and chat diffs use change bars without shifting the code column', () => {
  const markup = renderToStaticMarkup(<DiffCodeContent path="fibonacci.py" lines={[
    { kind: 'context', text: 'print(1)', oldLine: 4, newLine: 4 },
    { kind: 'remove', text: 'print(2)', oldLine: 5 },
    { kind: 'add', text: 'print(3)', newLine: 5 },
  ]} />)

  expect(markup).toContain('data-diff-kind="remove"')
  expect(markup).toContain('data-diff-kind="add"')
  expect(markup).toContain('w-[2px]')
  expect(markup).toContain('Removed line')
  expect(markup).toContain('Added line')
  expect(markup).toContain('grid-template-columns:calc(1ch + 1.5rem) minmax(0, 1fr)')
  expect(markup).not.toContain('>+</span>')
  expect(markup).not.toContain('>−</span>')
})
