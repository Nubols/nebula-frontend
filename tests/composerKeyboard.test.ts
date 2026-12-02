import { expect, test } from 'bun:test'
import { composerEnterSubmits } from '../src/lib/composerKeyboard'

const enter = { key: 'Enter', shiftKey: false, altKey: false, ctrlKey: false, metaKey: false }

test('phone Enter inserts a newline; explicit keyboard submit still works', () => {
  expect(composerEnterSubmits(enter, true)).toBe(false)
  expect(composerEnterSubmits({ ...enter, ctrlKey: true }, true)).toBe(true)
  expect(composerEnterSubmits({ ...enter, metaKey: true }, true)).toBe(true)
})

test('desktop Enter sends, modifiers and composition retain native editing', () => {
  expect(composerEnterSubmits(enter, false)).toBe(true)
  for (const change of [{ shiftKey: true }, { altKey: true }, { isComposing: true }, { keyCode: 229 }]) {
    expect(composerEnterSubmits({ ...enter, ...change }, false)).toBe(false)
    expect(composerEnterSubmits({ ...enter, ...change }, true)).toBe(false)
  }
})
