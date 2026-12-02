import { expect, test } from 'bun:test'
import { advanceReveal, rehypeWordFade, revealRate, WORD_FADE_MS, wordEnds } from '../src/lib/streamReveal'

test('word ends include trailing whitespace', () => {
  expect(wordEnds('one two  three')).toEqual([4, 9, 14])
  expect(wordEnds('   ')).toEqual([])
})

test('reveal pace rises with the backlog and stays bounded', () => {
  expect(revealRate(1)).toBe(32)
  expect(revealRate(90)).toBeCloseTo(200)
  expect(revealRate(10_000)).toBe(900)
})

test('a large chunk is revealed over several frames, never past the text', () => {
  const text = Array.from({ length: 60 }, (_, index) => `word${index}`).join(' ')
  let state = { progress: 0, length: 0 }
  const lengths: number[] = []
  // 60 words at once: spread over many frames, done within about a second.
  for (let frame = 0; frame < 75 && state.length < text.length; frame++) {
    state = advanceReveal(text, state.progress, 16)
    lengths.push(state.length)
  }
  expect(lengths.length).toBeGreaterThan(5)
  expect(lengths.every((length, index) => index === 0 || length >= lengths[index - 1])).toBe(true)
  expect(state.length).toBe(text.length)
})

test('recent words fade from their first appearance, code stays whole', () => {
  const tree = { type: 'root', children: [
    { type: 'element', tagName: 'p', children: [{ type: 'text', value: 'old new' }] },
    { type: 'element', tagName: 'pre', children: [{ type: 'text', value: 'a b' }] },
  ] }
  const clock = { seen: [0], now: 100 }
  rehypeWordFade(clock)()(tree as never)
  const paragraph = tree.children[0].children as { type: string; value?: string; properties?: { style: string } }[]
  // "old" appeared at 0 (100 ms ago): still fading, with its age as a negative delay.
  expect(paragraph[0].properties?.style).toBe('animation-delay:-100ms')
  expect(paragraph[2].properties?.style).toBe('animation-delay:0ms')
  expect(tree.children[1].children).toEqual([{ type: 'text', value: 'a b' }])
  expect(clock.seen).toEqual([0, 100])
  // Once a fade is over the word is plain text again.
  const later = { type: 'root', children: [{ type: 'text', value: 'old new' }] }
  rehypeWordFade({ seen: [0, 100], now: 100 + WORD_FADE_MS })()(later as never)
  expect(later.children).toEqual([{ type: 'text', value: 'old new' }])
})
