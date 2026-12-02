export interface ComposerKey {
  key: string
  shiftKey: boolean
  altKey: boolean
  ctrlKey: boolean
  metaKey: boolean
  isComposing?: boolean
  keyCode?: number
}

export function composerEnterSubmits(event: ComposerKey, touchInput: boolean): boolean {
  return event.key === 'Enter' && !event.isComposing && event.keyCode !== 229
    && !event.shiftKey && !event.altKey && (!touchInput || event.ctrlKey || event.metaKey)
}

export function touchComposerInput(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(hover: none) and (pointer: coarse)').matches
}
