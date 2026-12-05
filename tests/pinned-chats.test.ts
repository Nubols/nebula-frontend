import { expect, test } from 'bun:test'
import { projectGroups } from '../src/lib/projectGroups'
import type { ChatSession } from '../src/lib/api'

const chat = (name: string, extra: Partial<ChatSession> = {}): ChatSession =>
  ({ name, cwd: '/w/app', workspace_root: '/w', ...extra })

test('pinned chats come first in their project, most recently pinned first, with their subagents', () => {
  const [group] = projectGroups([
    chat('a'),
    chat('b', { pinned_at_ms: 10 }),
    chat('b-child', { kind: 'subagent', parent_chat: 'b', depth: 1 }),
    chat('c'),
    chat('d', { pinned_at_ms: 20 }),
  ])
  expect(group.chats.map(item => item.name)).toEqual(['d', 'b', 'b-child', 'a', 'c'])
})

test('without pins the order is unchanged', () => {
  const [group] = projectGroups([chat('a'), chat('b', { pinned_at_ms: 0 }), chat('c')])
  expect(group.chats.map(item => item.name)).toEqual(['a', 'b', 'c'])
})
