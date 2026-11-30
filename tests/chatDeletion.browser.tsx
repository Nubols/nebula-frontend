import { StrictMode, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { useChats } from '../src/hooks/useChats'
import { configureRuntimeTransport } from '../src/lib/api'

let latest: ReturnType<typeof useChats>
let finishSlowDelete = () => {}
let deleteStarted = false
let slowFinished = false
let refreshBeforeCompletion = false
let running = false
const catalog = new Set(['failed', 'slow', 'kept'])
configureRuntimeTransport({
  request: async (path, init) => {
    if (init?.method === 'DELETE') {
      deleteStarted = true
      if (path === '/chat/failed') return Response.json({ error: 'Delete failed' }, { status: 500 })
      await new Promise<void>(resolve => { finishSlowDelete = resolve })
      catalog.delete('slow')
      slowFinished = true
      return Response.json({ ok: true })
    }
    if (path === '/chats') {
      if (deleteStarted && !slowFinished) refreshBeforeCompletion = true
      return Response.json({ chats: [...catalog].map(name => ({ name })) })
    }
    throw new Error(`Unexpected request: ${path}`)
  },
  stream: () => ({ cancel() {} }),
  reconnectingStream: () => ({ cancel() {} }),
})
export function App() {
  const chats = useChats()
  useLayoutEffect(() => { latest = chats })
  return null
}
const root = createRoot(document.getElementById('root')!)
root.render(<StrictMode><App /></StrictMode>)
const pause = () => new Promise(resolve => setTimeout(resolve, 40))
const assert = (value: unknown, label: string) => { if (!value) throw new Error(label) }
async function check() {
  await pause()
  assert(!latest.loading && latest.chats.length === 3, 'initial catalog loads')
  running = true
  const removal = latest.removeMany(['failed', 'slow']).then(
    () => { throw new Error('partial failure must reject') },
    error => { running = false; return error },
  )
  await pause()
  assert(running, 'bulk deletion waits for the slower request after one failure')
  assert(!refreshBeforeCompletion, 'catalog is not refreshed while deletions are outstanding')
  finishSlowDelete()
  const error = await removal
  await pause()
  assert(error.message === 'Failed to delete chat (500)', 'the deletion error reaches the caller')
  assert(latest.chats.map(chat => chat.name).join(',') === 'failed,kept', 'only failed deletions return to the sidebar')
  root.unmount()
  document.getElementById('results')!.textContent = 'PASS: partial bulk failure waits for all deletes; refresh follows completion; failed sessions restored'
}
void check().catch(error => {
  root.unmount()
  document.getElementById('results')!.textContent = `FAIL: ${error.stack}`
})
