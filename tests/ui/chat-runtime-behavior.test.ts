import { describe, expect, test } from 'bun:test'
import { projectGroups } from '../../src/lib/projectGroups'
import { isForegroundRun } from '../../src/hooks/useChat'
import type { ChatSession, RunInfo } from '../../src/lib/api'

function run(source: string): RunInfo {
  return {
    id: `run-${source}`,
    chat: 'parent',
    parent: null,
    source,
    label: source,
    status: 'running',
    input_prompt: '',
    input_options: [],
    started_at_ms: 1,
    updated_at_ms: 1,
    cancellable: true,
  }
}

describe('background chat behavior', () => {
  test('groups a subagent with its parent project even for legacy child metadata', () => {
    const chats: ChatSession[] = [
      {
        name: 'parent',
        cwd: '/home/nebula/workspace/gradient',
        workspace_root: '/home/nebula/workspace',
      },
      {
        name: 'sub-review',
        kind: 'subagent',
        parent_chat: 'parent',
        cwd: '/home/nebula/workspace',
        workspace_root: '/home/nebula/workspace',
      },
    ]

    const groups = projectGroups(chats)
    expect(groups).toHaveLength(1)
    expect(groups[0]?.label).toBe('gradient')
    expect(groups[0]?.chats.map(chat => chat.name)).toEqual(['parent', 'sub-review'])
  })

  test('only foreground turns lock the chat composer', () => {
    expect(isForegroundRun(run('http'))).toBe(true)
    expect(isForegroundRun(run('subagent'))).toBe(true)
    expect(isForegroundRun(run('gmail'))).toBe(false)
    expect(isForegroundRun(run('subagent:sub-review'))).toBe(false)
    expect(isForegroundRun(null)).toBe(false)
  })
})
