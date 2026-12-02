/**
 * Streamed answers are revealed word by word at a steady pace, and each word
 * fades in. Providers deliver text in uneven chunks; pacing spreads a large
 * chunk over several frames, and the pace rises with the backlog so the
 * reveal never falls far behind.
 */

/** How long one word takes to fade in. */
export const WORD_FADE_MS = 420

const MIN_WORDS_PER_SECOND = 32
const MAX_WORDS_PER_SECOND = 900
/** The backlog is cleared within about this long. */
const CATCH_UP_SECONDS = 0.45

/** Offsets just past each word (and its trailing spaces) in `text`. */
export function wordEnds(text: string): number[] {
  const ends: number[] = []
  const pattern = /\S+\s*/g
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) ends.push(match.index + match[0].length)
  return ends
}

/** Words per second for a given number of words still hidden. */
export function revealRate(backlogWords: number): number {
  return Math.min(MAX_WORDS_PER_SECOND, Math.max(MIN_WORDS_PER_SECOND, backlogWords / CATCH_UP_SECONDS))
}

/**
 * Advances a reveal by `elapsedMs`. `progress` counts revealed words
 * (fractional between frames); returns the new progress and the character
 * offset to show.
 */
export function advanceReveal(text: string, progress: number, elapsedMs: number): { progress: number; length: number } {
  const ends = wordEnds(text)
  if (ends.length === 0) return { progress: 0, length: text.length }
  const backlog = ends.length - progress
  const next = Math.min(ends.length, progress + revealRate(backlog) * Math.max(0, elapsedMs) / 1000)
  const whole = Math.floor(next)
  return { progress: next, length: whole >= ends.length ? text.length : whole === 0 ? 0 : ends[whole - 1] }
}

// A minimal hast shape: enough to walk the tree react-markdown builds.
interface HastText { type: 'text'; value: string }
interface HastElement { type: 'element'; tagName: string; properties?: Record<string, unknown>; children: HastNode[] }
type HastNode = HastText | HastElement | { type: string; children?: HastNode[] }

export interface WordFadeClock {
  /** When each rendered word first appeared, by its position in the answer. */
  seen: number[]
  now: number
  /** No word starts fading in before this time (lets a replaced row fade out first). */
  notBefore?: number
}

const SKIPPED = new Set(['pre', 'code'])

/**
 * A rehype plugin: words that appeared less than WORD_FADE_MS ago are wrapped
 * in a span that fades in. Its animation starts in the past (a negative delay)
 * by the word's age, so re-rendering or remounting the Markdown never
 * restarts a fade. Code is left whole.
 */
export function rehypeWordFade(clock: WordFadeClock) {
  return () => (tree: HastNode) => {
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
          const seen = clock.seen[index] ??= Math.max(clock.now, clock.notBefore ?? 0)
          index++
          const age = clock.now - seen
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
