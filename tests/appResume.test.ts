import { afterAll, expect, test } from 'bun:test'

// A minimal page: the resume signal only needs these events.
const page = Object.assign(new EventTarget(), { visibilityState: 'visible' as 'visible' | 'hidden' })
const view = new EventTarget()
const saved = { document: globalThis.document, window: globalThis.window }
Object.assign(globalThis, { document: page, window: view })
afterAll(() => Object.assign(globalThis, saved))

const { onAppResume } = await import('../src/runtime/appResume')
const { createHttpRuntimeTransport } = await import('../src/runtime/transport')

let now = 1_000_000
const realNow = Date.now
Date.now = () => now
afterAll(() => { Date.now = realNow })

function leaveFor(ms: number) {
  page.visibilityState = 'hidden'
  page.dispatchEvent(new Event('visibilitychange'))
  now += ms
  page.visibilityState = 'visible'
  page.dispatchEvent(new Event('visibilitychange'))
}

test('the app resumes after a real absence, not after a quick switch', () => {
  let resumed = 0
  const stop = onAppResume(() => { resumed++ })
  leaveFor(300)
  expect(resumed).toBe(0)
  leaveFor(5_000)
  expect(resumed).toBe(1)
  // iOS restoring a web app from its page cache, and the network returning.
  view.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
  view.dispatchEvent(new Event('online'))
  expect(resumed).toBe(3)
  stop()
  leaveFor(5_000)
  expect(resumed).toBe(3)
})

test('a reconnecting stream starts over when the app resumes, even if its connection never failed', async () => {
  const opened: AbortSignal[] = []
  // A connection a suspended app leaves behind: it never sends or fails.
  const fetch = (_url: string | URL | Request, init?: RequestInit) => {
    opened.push(init!.signal!)
    return Promise.resolve(new Response(new ReadableStream({ start() {} }), { headers: { 'Content-Type': 'text/event-stream' } }))
  }
  const transport = createHttpRuntimeTransport('/api', { fetch: fetch as typeof globalThis.fetch })
  const subscription = transport.reconnectingStream('/runs/events', { onEvent: () => {}, onError: () => {} })
  await Promise.resolve()
  expect(opened.length).toBe(1)
  leaveFor(5_000)
  expect(opened.length).toBe(2)
  expect(opened[0].aborted).toBe(true)
  expect(opened[1].aborted).toBe(false)
  subscription.cancel()
  expect(opened[1].aborted).toBe(true)
  leaveFor(5_000)
  expect(opened.length).toBe(2)
})
