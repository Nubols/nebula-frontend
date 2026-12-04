import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { HelpHint } from '../../src/components/ui/help-hint'
import { capabilityHelp } from '../../src/lib/capabilityHelp'

test('the help hint is a labelled, focusable button', () => {
  const html = renderToStaticMarkup(<HelpHint label={capabilityHelp.rules.question}>{capabilityHelp.rules.text}</HelpHint>)
  expect(html).toContain('<button type="button" aria-label="What is a rule?"')
})

test('every editor kind has an explanation', () => {
  for (const kind of ['agents', 'mcps', 'skills', 'rules', 'commands', 'hooks'] as const) {
    expect(capabilityHelp[kind].question).toMatch(/^What is an? .+\?$/)
    expect(capabilityHelp[kind].text.length).toBeGreaterThan(40)
  }
})
