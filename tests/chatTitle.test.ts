import { expect, test } from 'bun:test'
import { displayChatTitle } from '../src/lib/chatTitle'

test('preserves title casing and decodes filename punctuation like the TUI', () => {
  expect(displayChatTitle('Why_Python_3.12_over_3.14%3F')).toBe('Why Python 3.12 over 3.14?')
  expect(displayChatTitle('Who_are_you%3F')).toBe('Who are you?')
  expect(displayChatTitle('Objective_comparison_of_Messi_and_Ronaldo’s_careers')).toBe('Objective comparison of Messi and Ronaldo’s careers')
  expect(displayChatTitle('old-chat-slug')).toBe('old chat slug')
  expect(displayChatTitle('Compare_GPT-5_and_Claude')).toBe('Compare GPT-5 and Claude')
})

test('retains malformed escapes and escaped controls without hiding punctuation', () => {
  expect(displayChatTitle('Title%ZZ%0A%7F%3F')).toBe('Title%ZZ%0A%7F?')
  expect(displayChatTitle('caf%C3%A9_%5F')).toBe('café _')
})
