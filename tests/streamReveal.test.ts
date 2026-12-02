import { expect, test } from 'bun:test'
import { CHUNK_SPREAD_MS, rehypeWordFade, scheduleNewWords, WORD_FADE_MS, WORD_STAGGER_MS } from '../src/lib/streamReveal'

test('new words start fading at once, a few ms apart within a chunk', () => {
  const seen: number[] = []
  scheduleNewWords(seen, 3, 1000)
  expect(seen).toEqual([1000, 1000 + WORD_STAGGER_MS, 1000 + 2 * WORD_STAGGER_MS])
  scheduleNewWords(seen, 3, 2000)
  expect(seen).toHaveLength(3)
  scheduleNewWords(seen, 4, 2000)
  expect(seen[3]).toBe(2000)
})

test('a large chunk never spreads its fades longer than the cap', () => {
  const seen: number[] = []
  scheduleNewWords(seen, 200, 0)
  expect(seen[0]).toBe(0)
  expect(seen[199]).toBeLessThan(CHUNK_SPREAD_MS)
})

test('recent words fade from their first appearance, code stays whole', () => {
  const tree = { type: 'root', children: [
    { type: 'element', tagName: 'p', children: [{ type: 'text', value: 'old new' }] },
    { type: 'element', tagName: 'pre', children: [{ type: 'text', value: 'a b' }] },
  ] }
  const clock = { seen: [0], now: 100 }
  rehypeWordFade(clock)()(tree as never)
  const paragraph = tree.children[0].children as { type: string; value?: string; properties?: { style: string } }[]
  // "old" appeared 100 ms ago: still fading, with its age as a negative delay.
  expect(paragraph[0].properties?.style).toBe('animation-delay:-100ms')
  expect(paragraph[2].properties?.style).toBe('animation-delay:0ms')
  expect(tree.children[1].children).toEqual([{ type: 'text', value: 'a b' }])
  // Once a fade is over the word is plain text again.
  const later = { type: 'root', children: [{ type: 'text', value: 'old new' }] }
  rehypeWordFade({ seen: clock.seen, now: 100 + CHUNK_SPREAD_MS + WORD_FADE_MS })()(later as never)
  expect(later.children).toEqual([{ type: 'text', value: 'old new' }])
})
