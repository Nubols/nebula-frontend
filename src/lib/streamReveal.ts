/**
 * Streamed answers show each word as it arrives, fading it in. A chunk's
 * words start their fades evenly spaced over the time since the previous
 * chunk, so text arriving in uneven bursts reads at a steady cadence; the
 * spread never exceeds CHUNK_SPREAD_MS, so the fade trails the stream by at
 * most that much. Words are laid out the moment they arrive.
 */

/** How long one word takes to fade in. */
export const WORD_FADE_MS = 320
/** Gap between fade starts when the arrival rate is unknown (the first chunk). */
export const WORD_STAGGER_MS = 12
/** Slowest cadence: after a pause, words still follow each other quickly. */
export const MAX_WORD_GAP_MS = 40
/** The last word of a chunk starts fading at most this long after it arrived. */
export const CHUNK_SPREAD_MS = 250

// A minimal hast shape: enough to walk the tree react-markdown builds.
interface HastText { type: 'text'; value: string }
interface HastElement { type: 'element'; tagName: string; properties?: Record<string, unknown>; children: HastNode[] }
type HastNode = HastText | HastElement | { type: string; children?: HastNode[] }

export interface FadeTimeline {
  /** When each word starts fading in, by its position in the answer. */
  starts: number[]
  /** When the previous chunk arrived. */
  lastArrival: number | null
}

export const createFadeTimeline = (): FadeTimeline => ({ starts: [], lastArrival: null })

export interface WordFadeClock {
  timeline: FadeTimeline
  /** Defaults to performance.now(). */
  now?: number
}

const SKIPPED = new Set(['pre', 'code'])

/** Schedules the fade starts of words new in this render. */
export function scheduleNewWords(timeline: FadeTimeline, total: number, now: number): void {
  const { starts } = timeline
  const fresh = total - starts.length
  if (fresh <= 0) return
  const interval = timeline.lastArrival === null ? fresh * WORD_STAGGER_MS : now - timeline.lastArrival
  const gap = Math.min(interval / fresh, MAX_WORD_GAP_MS, CHUNK_SPREAD_MS / fresh)
  // Continue after words still waiting to start, so the order and cadence hold.
  let start = Math.max(now, starts.length ? starts[starts.length - 1] + gap : now)
  for (let index = 0; index < fresh; index++, start += gap) starts.push(start)
  timeline.lastArrival = now
}

/**
 * A rehype plugin: words still fading are wrapped in a span whose animation
 * is offset by the word's age (a negative delay), so re-rendering never
 * restarts a fade. Code is left whole.
 *
 * Within one parent, either every word is wrapped or none is. React keys
 * these spans by position ("span-0", "span-1", ...), so unwrapping a finished
 * word in front of newer ones would shift the keys and hand a new word a
 * span whose fade already ended, making it appear at full opacity. Wrapped
 * words are only ever appended; a parent goes back to plain text once all
 * of its words have finished fading.
 */
export function rehypeWordFade(clock: WordFadeClock) {
  return () => (tree: HastNode) => {
    const now = clock.now ?? performance.now()
    const { starts } = clock.timeline
    scheduleNewWords(clock.timeline, countWords(tree), now)
    let index = 0
    const visit = (node: HastNode) => {
      if (!('children' in node) || !node.children) return
      if (node.type === 'element' && SKIPPED.has((node as HastElement).tagName)) {
        index += countWords(node)
        return
      }
      // First pass: is any of this parent's own text still fading?
      let probe = index
      let fading = false
      for (const child of node.children) {
        if (child.type !== 'text') { probe += countWords(child); continue }
        for (const word of (child as HastText).value.split(/\s+/)) {
          if (word && now - starts[probe++] < WORD_FADE_MS) fading = true
        }
      }
      const children: HastNode[] = []
      for (const child of node.children) {
        if (child.type !== 'text') {
          visit(child)
          children.push(child)
          continue
        }
        if (!fading) {
          index += countWords(child)
          children.push(child)
          continue
        }
        let plain = ''
        for (const part of (child as HastText).value.split(/(\s+)/)) {
          if (!part) continue
          if (/^\s+$/.test(part)) { plain += part; continue }
          const age = now - starts[index++]
          if (plain) children.push({ type: 'text', value: plain })
          plain = ''
          children.push({
            type: 'element', tagName: 'span',
            properties: { className: ['stream-word'], style: `animation-delay:${-Math.round(Math.min(age, WORD_FADE_MS))}ms` },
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
