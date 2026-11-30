import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { ProviderSettings } from '../../src/components/workspace/ProviderSettings'
import type { RuntimeTransport } from '../../src/runtime/transport'
import { ModelSourceIcon } from '../../src/components/ui/model-icon'

test('provider panel renders standalone, as it does in welcome setup', () => {
  expect(() =>
    renderToStaticMarkup(<ModelSourceIcon model="codex" provider="codex" />),
  ).toThrow('TooltipProvider')
  const transport = {
    request: async () => new Response('{}'),
  } as RuntimeTransport
  const html = renderToStaticMarkup(<ProviderSettings transport={transport} />)
  expect(html).toContain('Codex')
  expect(html).toContain('OpenCode Go')
  // Web tools share the API-key card; it hides only after a 404 from older runtimes.
  expect(html).toContain('Firecrawl')
  expect(html).toContain('OpenRouter')
  expect(html).toContain('Ollama')
})
