// Serve with `bun run dev`, then open /tests/sidebarEdges.browser.html.
import { createRoot } from 'react-dom/client'
import { Sidebar } from '../src/components/layout/Sidebar'
import { WorkbenchMenu } from '../src/components/workspace/WorkbenchMenu'
import '../src/index.css'
const noop = () => {}
createRoot(document.getElementById('root')!).render(<div className="flex h-[80vh] w-full">
  <Sidebar chats={[]} activeChat={null} activeView="sessions" onSelect={noop} onNew={noop} onNewInProject={noop} onDelete={async () => {}} onDeleteProject={async () => {}} onToggleHooks={async () => {}} onAgents={noop} onConnections={noop} onSearch={noop} onSettings={noop} brandLabel="Nubols" identityLabel="Test" identityInitial="T" externalNavigation={[]} overShader={false} />
  <div className="flex-1" />
  <WorkbenchMenu open onOpenChange={noop} tabs={[]} activeView={null} onSelect={noop} onSelectTab={noop} onCloseTab={noop} overShader={false} />
</div>)
const pause = () => new Promise(resolve => setTimeout(resolve, 300))
const assert = (value: unknown, label: string) => { if (!value) throw new Error(label) }
async function run() {
  await pause()
  const left = document.querySelector<HTMLElement>('.sidebar-resize-handle')!
  const right = document.querySelector<HTMLElement>('.workbench-resize-handle')!
  assert(left && right, 'both desktop resize handles mounted')
  assert(!right.closest('aside'), 'right highlight is outside the clipping aside')
  for (const theme of ['dark', 'light']) {
    document.documentElement.dataset.theme = theme
    for (const handle of [left, right]) handle.dataset.resizing = 'true'
    await pause()
    const a = getComputedStyle(left, '::after'), b = getComputedStyle(right, '::after')
    assert(a.backgroundImage === b.backgroundImage && a.width === b.width && a.opacity === b.opacity && b.opacity === '1', `${theme}: matching active gradient`)
    assert(b.left === '0px', `${theme}: right highlight stays within clipping boundary`)
    const handle = right.getBoundingClientRect(), aside = document.querySelector('#workspace-tools-sidebar')!.getBoundingClientRect()
    assert(Math.abs(handle.left - aside.left) < 0.5, `${theme}: highlight overlays existing border`)
    assert(document.elementFromPoint(handle.left + 1, handle.top + handle.height / 2) === right, `${theme}: edge receives pointer input`)
  }
  for (const handle of [left, right]) handle.dataset.resizing = 'false'
  document.getElementById('results')!.textContent = 'PASS: matching sidebar highlights in dark/light; unclipped border; edge pointer access'
}
void run().catch(error => { document.getElementById('results')!.textContent = `FAIL: ${error.stack}` })
