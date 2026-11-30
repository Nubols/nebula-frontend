import { expect, test } from 'bun:test'
import { dominantColor } from '../src/lib/iconAccent'

const pixels = (...colors: Array<[number, number, number, number, number]>) =>
  colors.flatMap(([r, g, b, a, count]) => Array.from({ length: count }, () => [r, g, b, a]).flat())

test('picks the strongest hue of a logo', () => {
  // Claude-like orange on a transparent background, with some white.
  expect(dominantColor(pixels([217, 119, 87, 255, 200], [255, 255, 255, 255, 300], [0, 0, 0, 0, 500]))).toBe('rgb(217 119 87)')
  // More blue than orange.
  expect(dominantColor(pixels([66, 133, 244, 255, 300], [217, 119, 87, 255, 100]))).toBe('rgb(66 133 244)')
})

test('black, white and grey logos have no accent', () => {
  expect(dominantColor(pixels([0, 0, 0, 255, 400], [255, 255, 255, 255, 400], [128, 128, 128, 255, 400]))).toBe(null)
  expect(dominantColor([])).toBe(null)
})
