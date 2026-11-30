import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { ConfirmBanner } from '../../src/components/layout/ChatPanel'

test('turn approval is offered only when the runtime supports it', () => {
  const render = (options: string[]) => renderToStaticMarkup(<ConfirmBanner
    pending={{ id: 'permission', prompt: 'Allow tool: Bash\nRun command: make', options }}
    onRespond={() => {}} />)
  const current = render(['Yes', 'Yes, and auto-accept for this turn', 'No'])
  expect(current).toContain('This turn')
  expect(current).toContain('Reject')
  expect(current).not.toContain('Add as safe')
  expect(render(['Yes', 'No'])).not.toContain('This turn')
})
