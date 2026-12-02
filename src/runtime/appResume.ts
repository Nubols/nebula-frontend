/**
 * "The app is back": the page became visible after being hidden for a
 * while, was restored from the back/forward cache, or the network returned.
 *
 * iOS suspends a web app (above all one added to the home screen) as soon as
 * it leaves the screen and silently drops its open connections: a streaming
 * fetch then neither delivers data nor fails, so nothing reconnects. Streams
 * listen for this signal and reconnect instead of waiting on a dead socket.
 */
type Listener = () => void

/** Shorter absences (a quick tab switch) leave connections alone. */
const MINIMUM_HIDDEN_MS = 1500

const listeners = new Set<Listener>()
let hiddenAt: number | null = null
let installed = false

export function emitAppResume() {
  for (const listener of [...listeners]) listener()
}

function install() {
  if (installed || typeof document === 'undefined' || typeof window === 'undefined') return
  installed = true
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now()
      return
    }
    const away = hiddenAt === null ? 0 : Date.now() - hiddenAt
    hiddenAt = null
    if (away >= MINIMUM_HIDDEN_MS) emitAppResume()
  })
  window.addEventListener('pageshow', event => { if (event.persisted) emitAppResume() })
  window.addEventListener('online', () => emitAppResume())
}

/** Calls `listener` each time the app comes back; returns the unsubscribe. */
export function onAppResume(listener: Listener): () => void {
  install()
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
