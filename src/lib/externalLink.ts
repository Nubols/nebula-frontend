import { getRuntimeHostServices } from '../runtime/hostServices'
import type { MouseEvent } from 'react'

export async function openExternalUrl(url: string): Promise<void> {
  const host = getRuntimeHostServices()
  if (host.openExternalUrl) {
    await host.openExternalUrl(url)
    return
  }
  const browser = window.open(url, '_blank')
  if (!browser) throw new Error('Browser window was blocked')
  browser.opener = null
}

/** Keep native links in the user's browser; Web links retain normal anchor behavior. */
export function openExternalLink(event: MouseEvent<HTMLAnchorElement>, onError: (message: string) => void) {
  if (!getRuntimeHostServices().interceptExternalLinks) return
  event.preventDefault()
  const url = event.currentTarget.href
  void openExternalUrl(url)
    .catch(() => onError('Could not open your browser. Please open the link manually.'))
}
