import { expect, test } from 'bun:test'
import { normalizeMathDelimiters } from '../src/lib/mathDelimiters'

test('\\[ … \\] on its own line becomes a display block', () => {
  expect(normalizeMathDelimiters('Then:\n\n\\[ P(\\text{at least one})=1-(1-p)^n \\]\n\nDone.'))
    .toBe('Then:\n\n$$\nP(\\text{at least one})=1-(1-p)^n\n$$\n\nDone.')
  expect(normalizeMathDelimiters('\\[\na^2+b^2=c^2\n\\]')).toBe('$$\na^2+b^2=c^2\n$$')
})

test('\\( … \\) and an in-sentence \\[ … \\] become inline math', () => {
  expect(normalizeMathDelimiters('Here, \\(p=1/13{,}750\\) per chest and \\(n\\) chests.'))
    .toBe('Here, $$p=1/13{,}750$$ per chest and $$n$$ chests.')
  expect(normalizeMathDelimiters('so \\[x=1\\] holds')).toBe('so $$x=1$$ holds')
})

test('single-dollar math follows the Pandoc rule, so prices stay text', () => {
  expect(normalizeMathDelimiters('where $x^2$ grows')).toBe('where $$x^2$$ grows')
  expect(normalizeMathDelimiters('It costs $5 and $10 later.')).toBe('It costs $5 and $10 later.')
  expect(normalizeMathDelimiters('between $5 and $10')).toBe('between $5 and $10')
  expect(normalizeMathDelimiters('a $ b $ c')).toBe('a $ b $ c')
  expect(normalizeMathDelimiters('escaped \\$x$ stays')).toBe('escaped \\$x$ stays')
})

test('existing $$ math is kept as written', () => {
  expect(normalizeMathDelimiters('$$\na+b\n$$ and $$c$$')).toBe('$$\na+b\n$$ and $$c$$')
})

test('code is never rewritten', () => {
  const fenced = '```latex\n\\[ x \\] and $y$\n```\nafter \\(z\\)'
  expect(normalizeMathDelimiters(fenced)).toBe('```latex\n\\[ x \\] and $y$\n```\nafter $$z$$')
  expect(normalizeMathDelimiters('run `echo $HOME $PATH` and `\\(a\\)` then $b$'))
    .toBe('run `echo $HOME $PATH` and `\\(a\\)` then $$b$$')
})

test('text without math is returned unchanged', () => {
  const text = 'Plain text with (parentheses) and [brackets].'
  expect(normalizeMathDelimiters(text)).toBe(text)
})
