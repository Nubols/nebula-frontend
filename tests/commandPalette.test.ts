import { expect, test } from 'bun:test'
import { matchingCommands, slashCommandToken } from '../src/lib/commandPalette'

const commands = [
  { name: 'compact', description: 'Compact context' },
  { name: 'context', description: 'Show context' },
  { name: 'cwd', description: 'Change directory' },
]

test('finds slash commands only at the start or after whitespace', () => {
  expect(slashCommandToken('/co', 3)).toEqual({ start: 0, end: 3, query: 'co' })
  expect(slashCommandToken('please /co', 10)).toEqual({ start: 7, end: 10, query: 'co' })
  expect(slashCommandToken('https://co', 10)).toBeNull()
})

test('matches commands by contained text like the TUI finder', () => {
  expect(matchingCommands(commands, 'co').map(command => command.name)).toEqual(['compact', 'context'])
})
