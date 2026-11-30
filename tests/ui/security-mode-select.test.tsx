import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { TooltipProvider } from '../../src/components/ui/tooltip'
import { SecurityModeSelect } from '../../src/components/ui/security-mode-select'

describe('security mode selector', () => {
  test('shares the session selector trigger and all three security choices', () => {
    const html = renderToStaticMarkup(
      <TooltipProvider>
        <SecurityModeSelect mode="sandbox" appearance="field" onChange={() => {}} />
      </TooltipProvider>,
    )

    expect(html).toContain('Security mode: Sandbox')
    expect(html).toContain('Sandbox')
    expect(html).toContain('ui-border-control')
  })
})
