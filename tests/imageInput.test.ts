import { expect, test } from 'bun:test'
import { editImageTokens, imageSpans } from '../src/lib/imageInput'
test('deleting either boundary removes the entire image marker', () => {
  expect(editImageTokens('See [Image 1] now', 'See [Image 1 now', ['[Image 1]'])).toEqual({value:'See  now',cursor:4})
  expect(editImageTokens('See [Image 1] now', 'See Image 1] now', ['[Image 1]'])).toEqual({value:'See  now',cursor:4})
})
test('ordinary edits preserve tokens and token ranges follow inserted text', () => {
  expect(editImageTokens('[Image 1]', 'A [Image 1]', ['[Image 1]']).value).toBe('A [Image 1]')
  expect(imageSpans('A [Image 1] B [Image 2]', ['[Image 1]','[Image 2]'])).toEqual([{start:2,end:11},{start:14,end:23}])
})
test('a selection crossing multiple images removes each whole marker', () => {
  expect(editImageTokens('A [Image 1] B [Image 2] C', 'A [I2] C', ['[Image 1]','[Image 2]']).value).toBe('A  C')
})
