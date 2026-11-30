import type { WorkspaceChange } from './api'
import type { ChatMessage } from '../hooks/useChat'

export const ALL_REVIEW_TURNS = 'all'
export const LATEST_REVIEW_TURN = 'latest'

// A stable key during token streaming; changes only when a turn ends or stops.
export function reviewCompletionRevision(messages: ChatMessage[]): string {
  for (let index = messages.length - 1; index >= 0; index--) {
    const message = messages[index]
    if (message.role === 'assistant' && !message.streaming && message.completedAtMs)
      return `${message.id}:${message.completedAtMs}:${message.stopped ? 'stopped' : 'done'}`
  }
  return ''
}

export function workspaceRefreshRevision(messages: ChatMessage[]): string {
  let toolResult = ''
  for (let messageIndex = messages.length - 1; messageIndex >= 0 && !toolResult; messageIndex--) {
    const message = messages[messageIndex]
    // A completed turn is already represented by its completion revision.
    // Do not rescan old transcripts on every streamed token.
    if (message.role === 'assistant' && !message.streaming && message.completedAtMs) break
    for (let blockIndex = message.blocks.length - 1; blockIndex >= 0; blockIndex--) {
      const block = message.blocks[blockIndex]
      if (block.type === 'tool_call' && block.result !== undefined &&
          ['editfile', 'bash', 'workspacechanges'].includes(block.name.toLowerCase().replace(/[^a-z]/g, ''))) {
        toolResult = `${message.id}:${block.id ?? blockIndex}`
        break
      }
    }
  }
  return `${reviewCompletionRevision(messages)}|${toolResult}`
}

export interface ReviewTurnGroup {
  id: string
  runId: string | null
  changes: WorkspaceChange[]
  lastChangeIndex: number
}

export interface ReviewTurnOption {
  value: string
  label: string
  detail: string
}

export function groupReviewChangesByTurn(changes: WorkspaceChange[]): ReviewTurnGroup[] {
  const grouped = new Map<string, ReviewTurnGroup>()
  changes.forEach((change, index) => {
    const runId = change.run_id?.trim() || null
    const id = runId ? `run:${runId}` : 'unattributed'
    const group = grouped.get(id) ?? { id, runId, changes: [], lastChangeIndex: index }
    group.changes.push(change)
    group.lastChangeIndex = index
    grouped.set(id, group)
  })

  return [...grouped.values()]
    .filter(group => group.runId !== null)
    .sort((left, right) => right.lastChangeIndex - left.lastChangeIndex)
    .concat([...grouped.values()].filter(group => group.runId === null))
}

export function reviewTurnOptions(
  groups: ReviewTurnGroup[],
  totalChanges: number,
): ReviewTurnOption[] {
  const attributed = groups.filter(group => group.runId !== null)
  const options = attributed.map((group, index) => ({
    value: index === 0 ? LATEST_REVIEW_TURN : group.id,
    label: index === 0 ? 'Latest turn' : index === 1 ? 'Previous turn' : `${index} turns ago`,
    detail: `${group.changes.length} ${group.changes.length === 1 ? 'change' : 'changes'}`,
  }))
  const unattributed = groups.find(group => group.runId === null)
  if (unattributed) {
    options.push({
      value: attributed.length === 0 ? LATEST_REVIEW_TURN : unattributed.id,
      label: 'Unattributed changes',
      detail: `${unattributed.changes.length} ${unattributed.changes.length === 1 ? 'change' : 'changes'}`,
    })
  }
  options.push({
    value: ALL_REVIEW_TURNS,
    label: 'All turns',
    detail: `${totalChanges} ${totalChanges === 1 ? 'change' : 'changes'}`,
  })
  return options
}

export function changesForReviewTurn(
  changes: WorkspaceChange[],
  groups: ReviewTurnGroup[],
  selection: string,
): WorkspaceChange[] {
  if (selection === ALL_REVIEW_TURNS) return changes
  if (selection === LATEST_REVIEW_TURN) return groups[0]?.changes ?? []
  return groups.find(group => group.id === selection)?.changes ?? []
}

export function reviewTurnSelectionForChange(
  groups: ReviewTurnGroup[],
  changeId: string,
): string | null {
  const group = groups.find(candidate => candidate.changes.some(change => change.id === changeId))
  if (!group) return null
  if (!group.runId) {
    return groups.some(candidate => candidate.runId !== null) ? group.id : LATEST_REVIEW_TURN
  }
  return groups.find(candidate => candidate.runId !== null)?.id === group.id
    ? LATEST_REVIEW_TURN
    : group.id
}
