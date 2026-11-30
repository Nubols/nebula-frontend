import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { CodeBlock } from '../src/components/ui/code-block'
import { codeLanguage } from '../src/lib/codeLanguages'

describe('CodeBlock', () => {
  test('resolves fence labels to highlighted languages', () => {
    expect(codeLanguage('sh')).toBe('bash')
    expect(codeLanguage('JSON')).toBe('json')
    expect(codeLanguage('text')).toBe('')
    expect(codeLanguage(undefined)).toBe('')
  })
  test('highlights code and offers a copy button with a label', () => {
    const html = renderToStaticMarkup(<CodeBlock code={'{"ok": true}'} language="json" />)
    expect(html).toContain('<span class="token" style="color:')
    expect(html).toContain('aria-label="Copy code"')
  })
  test('plain text keeps its first character without padding', () => {
    const html = renderToStaticMarkup(<CodeBlock code={'data: {"type":"text"}'} />)
    expect(html).toContain('data: {&quot;type&quot;:&quot;text&quot;}')
    expect(html).not.toContain('token')
  })
})
