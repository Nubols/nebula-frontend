/**
 * Streamed answers show each word as soon as it arrives, fading it in. A
 * chunk of several words starts their fades a few milliseconds apart, so it
 * reads word by word instead of landing as a block; the chunk is laid out at
 * once and the whole spread stays under CHUNK_SPREAD_MS.
 */

/** How long one word takes to fade in. */
export const WORD_FADE_MS = 320
/** Gap between fade starts of consecutive words in one chunk. */
export const WORD_STAGGER_MS = 12
/** The last word of a chunk starts fading at most this long after the first. */
export const CHUNK_SPREAD_MS = 120

// A minimal hast shape: enough to walk the tree react-markdown builds.
interface HastText { type: 'text'; value: string }
interface HastElement { type: 'element'; tagName: string; properties?: Record<string, unknown>; children: HastNode[] }
type HastNode = HastText | HastElement | { type: string; children?: HastNode[] }

export interface WordFadeClock {
  /** When each word starts fading in, by its position in the answer. */
  seen: number[]
  /** Defaults to performance.now(). */
  now?: number
}

const SKIPPED = new Set(['pre', 'code'])

/** When the words new in this render start fading: now, then a few ms apart. */
export function scheduleNewWords(seen: number[], total: number, now: number): void {
  const fresh = total - seen.length
  if (fresh <= 0) return
  const step = Math.min(WORD_STAGGER_MS, CHUNK_SPREAD_MS / fresh)
  const start = Math.max(now, seen.length ? seen[seen.length - 1] : now)
  for (let index = 0; index < fresh; index++) seen.push(start + index * step)
}

/**
 * A rehype plugin: words still fading are wrapped in a span whose animation
 * is offset by the word's age (a negative delay), so re-rendering or
 * remounting the Markdown never restarts a fade. Code is left whole.
 */
export function rehypeWordFade(clock: WordFadeClock) {
  return () => (tree: HastNode) => {
    const now = clock.now ?? performance.now()
    scheduleNewWords(clock.seen, countWords(tree), now)
    let index = 0
    const visit = (node: HastNode) => {
      if (!('children' in node) || !node.children) return
      if (node.type === 'element' && SKIPPED.has((node as HastElement).tagName)) {
        index += countWords(node)
        return
      }
      const children: HastNode[] = []
      for (const child of node.children) {
        if (child.type !== 'text') {
          visit(child)
          children.push(child)
          continue
        }
        let plain = ''
        for (const part of (child as HastText).value.split(/(\s+)/)) {
          if (!part) continue
          if (/^\s+$/.test(part)) { plain += part; continue }
          const age = now - clock.seen[index++]
          if (age >= WORD_FADE_MS) { plain += part; continue }
          if (plain) children.push({ type: 'text', value: plain })
          plain = ''
          children.push({
            type: 'element', tagName: 'span',
            properties: { className: ['stream-word'], style: `animation-delay:${-Math.round(age)}ms` },
            children: [{ type: 'text', value: part }],
          })
        }
        if (plain) children.push({ type: 'text', value: plain })
      }
      node.children = children
    }
    visit(tree)
  }
}

function countWords(node: HastNode): number {
  if (node.type === 'text') return (node as HastText).value.split(/\s+/).filter(Boolean).length
  return 'children' in node && node.children ? node.children.reduce((total, child) => total + countWords(child), 0) : 0
}
