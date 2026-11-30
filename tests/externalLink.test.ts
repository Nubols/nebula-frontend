import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { MouseEvent } from 'react'
import { openExternalLink } from '../src/lib/externalLink'
import { configureRuntimeHostServices } from '../src/runtime/hostServices'

const openUrl = mock(async (url: string) => { void url })

afterEach(() => {
  configureRuntimeHostServices({})
  openUrl.mockClear()
})

function linkEvent() {
  return { currentTarget: { href: 'https://auth.openai.com/codex/device' }, preventDefault: mock(() => {}) } as unknown as MouseEvent<HTMLAnchorElement>
}

describe('provider browser links', () => {
  test('retains normal browser navigation outside the desktop shell', () => {
    const event = linkEvent()
    openExternalLink(event, () => {})
    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(openUrl).not.toHaveBeenCalled()
  })

  test('opens desktop links through the system browser instead of a WebView popup', async () => {
    configureRuntimeHostServices({ interceptExternalLinks: true, openExternalUrl: openUrl })
    const event = linkEvent()
    openExternalLink(event, () => {})
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(openUrl).toHaveBeenCalledWith('https://auth.openai.com/codex/device')
  })

  test('reports opener failures so a pending sign-in does not silently stall', async () => {
    configureRuntimeHostServices({ interceptExternalLinks: true, openExternalUrl: openUrl })
    openUrl.mockRejectedValueOnce(new Error('Browser unavailable'))
    const onError = mock(() => {})
    openExternalLink(linkEvent(), onError)
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(onError).toHaveBeenCalledWith('Could not open your browser. Please open the link manually.')
  })
})
