import type { RuntimeCommand } from './api'

export interface SlashCommandToken {
  start: number
  end: number
  query: string
}

export function slashCommandToken(text: string, cursor: number): SlashCommandToken | null {
  const before = text.slice(0, cursor)
  const match = /(?:^|\s)\/([^\s/]*)$/.exec(before)
  if (!match) return null
  const slash = before.lastIndexOf('/')
  return { start: slash, end: cursor, query: match[1].toLowerCase() }
}

export function matchingCommands(commands: RuntimeCommand[], query: string): RuntimeCommand[] {
  const normalized = query.toLowerCase()
  return commands.filter(command => command.name.toLowerCase().includes(normalized))
}
