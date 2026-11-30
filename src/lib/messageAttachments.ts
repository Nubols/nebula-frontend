/** Hide transport paths in presentation while preserving the original model context. */
export interface MessageAttachment { path: string; name: string; label?: string }
export function messageAttachments(content: string): { text: string; names: string[]; entries: MessageAttachment[] } {
  const marker = '\n\nAttached files:\n'
  const start = content.lastIndexOf(marker)
  if (start < 0) return { text: content, names: [], entries: [] }
  const entries = content.slice(start + marker.length).split('\n').map(line => {
    const label = line.match(/^(\[Image [1-9]\d*\])\t/)?.[1]
    const path = label ? line.slice(label.length + 1) : line
    return { path, label, name: path.replace(/\\/g, '/').split('/').at(-1) || 'File' }
  })
  if (!entries.length || entries.some(entry => !/^(\/|[A-Za-z]:[\\/])/.test(entry.path))) return { text: content, names: [], entries: [] }
  return { text: content.slice(0, start), names: entries.map(entry => entry.name), entries }
}
