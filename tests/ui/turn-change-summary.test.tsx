import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { TurnChangeSummary } from '../../src/components/chat/TurnChangeSummary'
import type { WorkspaceChange } from '../../src/lib/api'

test('a changed file keeps its name whole and cuts the directory from its start', () => {
  const change = { id: 'c1', path: 'nubols-dev/nubols-agent/tests/architecture_boundaries.py', patch: '@@ -0,0 +1 @@\n+x\n' } as WorkspaceChange
  const html = renderToStaticMarkup(<TurnChangeSummary changes={[change]} />)
  expect(html).toContain('title="nubols-dev/nubols-agent/tests/architecture_boundaries.py"')
  expect(html).toContain('[direction:rtl]"><bdi>nubols-dev/nubols-agent/tests/</bdi>')
  expect(html).toContain('shrink-0 truncate">architecture_boundaries.py</span>')
})
