import { expect, test } from 'bun:test'
import { completedTurnWorkspaceChanges } from '../src/lib/turnWorkspaceChanges'
import type { ChatMessage } from '../src/hooks/useChat'

test('completed turn edits are summarized after the final assistant message only', () => {
  const messages: ChatMessage[] = [
    { id: 'user-1', role: 'user', blocks: [] },
    { id: 'assistant-1', role: 'assistant', blocks: [{
      type: 'tool_call', name: 'edit_file', args: {}, result: { change: {
        id: 'change-1', run_id: 'run-1', path: 'src/one.ts', operation: 'modify', status: 'applied', patch: 'patch',
      } },
    }] },
    { id: 'assistant-2', role: 'assistant', blocks: [{ type: 'text', content: 'Done.' }] },
    { id: 'user-2', role: 'user', blocks: [] },
    { id: 'assistant-3', role: 'assistant', streaming: true, blocks: [{
      type: 'tool_call', name: 'edit_file', args: {}, result: { change: {
        id: 'change-2', run_id: 'run-2', path: 'src/two.ts', operation: 'modify', status: 'applied',
      } },
    }] },
  ]

  const summaries = completedTurnWorkspaceChanges(messages)
  expect([...summaries.keys()]).toEqual(['assistant-2'])
  expect(summaries.get('assistant-2')?.map(change => change.id)).toEqual(['change-1'])
})

test('turn summaries deduplicate repeated ledger entries by change ID', () => {
  const recordedChange = { id: 'change-1', run_id: 'run-1', path: 'src/one.ts', operation: 'modify', status: 'applied' }
  const messages: ChatMessage[] = [
    { id: 'user', role: 'user', blocks: [] },
    { id: 'assistant', role: 'assistant', blocks: [1, 2].map(() => ({
      type: 'tool_call' as const,
      name: 'edit_file',
      args: {},
      result: { change: recordedChange },
    })) },
  ]
  expect(completedTurnWorkspaceChanges(messages).get('assistant')).toHaveLength(1)
})
