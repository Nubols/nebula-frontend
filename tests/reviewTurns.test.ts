import { expect, test } from 'bun:test'
import { ALL_REVIEW_TURNS, LATEST_REVIEW_TURN, changesForReviewTurn, groupReviewChangesByTurn, reviewCompletionRevision, workspaceRefreshRevision, reviewTurnOptions, reviewTurnSelectionForChange } from '../src/lib/reviewTurns'
import type { WorkspaceChange } from '../src/lib/api'
import type { ChatMessage } from '../src/hooks/useChat'

test('Review revision stays stable while streaming and advances on stop', () => {
  const prior: ChatMessage = { id: 'old', role: 'assistant', blocks: [], completedAtMs: 10 }
  const active: ChatMessage = { id: 'new', role: 'assistant', blocks: [], streaming: true }
  expect(reviewCompletionRevision([prior, active])).toBe('old:10:done')
  active.blocks = [{ type: 'text', content: 'more tokens' }]
  expect(reviewCompletionRevision([prior, active])).toBe('old:10:done')
  active.streaming = false
  active.stopped = true
  active.completedAtMs = 20
  expect(reviewCompletionRevision([prior, active])).toBe('new:20:stopped')
})

test('Workspace refresh advances on a file-affecting tool result, not on text tokens', () => {
  const message: ChatMessage = { id: 'turn', role: 'assistant', streaming: true, blocks: [] }
  expect(workspaceRefreshRevision([message])).toBe('|')
  message.blocks.push({ type: 'tool_call', id: 'edit-1', name: 'edit_file', args: {} })
  expect(workspaceRefreshRevision([message])).toBe('|')
  message.blocks.push({ type: 'text', content: 'streaming' })
  expect(workspaceRefreshRevision([message])).toBe('|')
  message.blocks[0] = { type: 'tool_call', id: 'edit-1', name: 'edit_file', args: {}, result: { ok: true } }
  expect(workspaceRefreshRevision([message])).toBe('|turn:edit-1')
  message.blocks[2] = { type: 'text', content: 'more tokens' }
  expect(workspaceRefreshRevision([message])).toBe('|turn:edit-1')
})

function change(id: string, run_id?: string): WorkspaceChange {
  return { id, run_id, path: `${id}.txt`, operation: 'modify', status: 'applied' }
}

test('Review changes group by run and present newest turns first', () => {
  const changes = [change('old-1', 'run-old'), change('new-1', 'run-new'), change('new-2', 'run-new')]
  const groups = groupReviewChangesByTurn(changes)

  expect(groups.map(group => group.runId)).toEqual(['run-new', 'run-old'])
  expect(changesForReviewTurn(changes, groups, LATEST_REVIEW_TURN).map(item => item.id))
    .toEqual(['new-1', 'new-2'])
  expect(changesForReviewTurn(changes, groups, groups[1].id).map(item => item.id))
    .toEqual(['old-1'])
  expect(changesForReviewTurn(changes, groups, ALL_REVIEW_TURNS)).toEqual(changes)
  expect(reviewTurnOptions(groups, changes.length).map(option => option.label))
    .toEqual(['Latest turn', 'Previous turn', 'All turns'])
  expect(reviewTurnSelectionForChange(groups, 'new-2')).toBe(LATEST_REVIEW_TURN)
  expect(reviewTurnSelectionForChange(groups, 'old-1')).toBe(groups[1].id)
  expect(reviewTurnSelectionForChange(groups, 'missing')).toBeNull()
})

test('Review keeps legacy changes without run IDs separately selectable', () => {
  const changes = [change('tracked', 'run-1'), change('legacy')]
  const groups = groupReviewChangesByTurn(changes)
  const options = reviewTurnOptions(groups, changes.length)
  const unattributed = options.find(option => option.label === 'Unattributed changes')

  expect(groups.map(group => group.runId)).toEqual(['run-1', null])
  expect(unattributed).toBeDefined()
  expect(changesForReviewTurn(changes, groups, unattributed!.value).map(item => item.id))
    .toEqual(['legacy'])
})
