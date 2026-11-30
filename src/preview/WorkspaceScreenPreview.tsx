import { useState } from 'react'
import { ContextSelect, LinkButton } from '../runtime/primitives'
import { workspacePreviewScenarios as scenarios } from './scenarios'



export default function WorkspaceScreenPreview() {
  const [screen, setScreen] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get('screen')
    return scenarios.find(item => item.value === requested)?.value ?? 'session'
  })
  const [width, setWidth] = useState('full')
  const href = '/?preview=' + screen
  const title = scenarios.find(item => item.value === screen)?.label ?? 'Workspace'
  return (
    <section className="space-y-3" aria-labelledby="workspace-screen-heading">
      <h2 id="workspace-screen-heading" className="text-lg font-semibold">Workspace screens</h2>
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-64 max-w-full"><ContextSelect ariaLabel="Workspace screen" options={scenarios} value={screen} onChange={setScreen} contentWidth="w-64 max-w-[calc(100vw-2rem)] max-h-72 overflow-y-auto" side="bottom" /></div>
        <div className="w-32"><ContextSelect ariaLabel="Screen width" options={[{ value: 'full', label: 'Full width' }, { value: '768', label: '768 px' }, { value: '375', label: '375 px' }]} value={width} onChange={setWidth} side="bottom" /></div>
        <LinkButton href={href} target="_blank" rel="noopener">Open screen</LinkButton>
      </div>
      <iframe key={screen} src={href} title={title} className="mx-auto block h-[min(80vh,820px)] w-full rounded-[var(--radius-surface)] ring-1 ring-[var(--color-border-default)]" style={{ maxWidth: width === 'full' ? undefined : Number(width) }} />
    </section>
  )
}
