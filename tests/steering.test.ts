import { expect, test } from 'bun:test'
import { applySteeredEvent, applySteerRequest, chatMessagesFromHistory, dropPendingSteer, type ChatMessage } from '../src/hooks/useChat'

test('a steered message splits the live reply and the reply keeps its id', () => {
  const live: ChatMessage = { id: 'live', role: 'assistant', streaming: true, createdAtMs: 1, blocks: [{ type: 'text', content: 'Working on it' }] }
  const user: ChatMessage = { id: 'u', role: 'user', createdAtMs: 1, blocks: [{ type: 'text', content: 'Fix the bug' }] }
  const next = applySteeredEvent([user, live], 'live', { role: 'user', content: 'also add tests', steered: true, created_at_ms: 5 })
  expect(next.map(message => message.role)).toEqual(['user', 'assistant', 'user', 'assistant'])
  expect(next[1]).toMatchObject({ streaming: false, blocks: [{ type: 'text', content: 'Working on it' }] })
  expect(next[1].id).not.toBe('live')
  expect(next[2]).toMatchObject({ steered: true, createdAtMs: 5, blocks: [{ type: 'text', content: 'also add tests' }] })
  expect(next[3]).toMatchObject({ id: 'live', streaming: true, blocks: [] })
})

test('an empty live reply is not left behind as a blank bubble', () => {
  const live: ChatMessage = { id: 'live', role: 'assistant', streaming: true, blocks: [] }
  const next = applySteeredEvent([live], 'live', { role: 'user', content: 'wait' })
  expect(next.map(message => message.role)).toEqual(['user', 'assistant'])
})

test('reopened chats show what the user wrote, never the harness note', () => {
  const [steered, legacy] = chatMessagesFromHistory([
    { role: 'user', content: 'also add tests', steered: true },
    { role: 'user', content: 'The user interrupted the previous response…\n\nThe user has something to say:\nstop', display_content: 'stop' },
  ])
  expect(steered).toMatchObject({ steered: true, blocks: [{ type: 'text', content: 'also add tests' }] })
  expect(legacy.blocks).toEqual([{ type: 'text', content: 'stop' }])
})

test('Steer shows the message at once, and the steered event confirms it without a second split', () => {
  const user: ChatMessage = { id: 'u', role: 'user', createdAtMs: 1, blocks: [{ type: 'text', content: 'Fix the bug' }] }
  const live: ChatMessage = { id: 'live', role: 'assistant', streaming: true, createdAtMs: 1, blocks: [{ type: 'text', content: 'Working' }] }
  const shown = applySteerRequest([user, live], 'pending', 'also add tests')
  expect(shown.map(message => message.role)).toEqual(['user', 'assistant', 'user', 'assistant'])
  expect(shown[2]).toMatchObject({ id: 'pending', steered: true, steerPending: true })
  expect(shown[3]).toMatchObject({ id: 'live', streaming: true, blocks: [] })
  const confirmed = applySteeredEvent(shown, 'live', { role: 'user', content: 'also add tests', steered: true, created_at_ms: 9 })
  expect(confirmed.map(message => message.role)).toEqual(['user', 'assistant', 'user', 'assistant'])
  expect(confirmed[2]).toMatchObject({ id: 'pending', steered: true, createdAtMs: 9 })
  expect(confirmed[2].steerPending).toBeUndefined()
})

test('Steer with no reply streaming waits for the turn, and an untaken steer is dropped', () => {
  const user: ChatMessage = { id: 'u', role: 'user', blocks: [{ type: 'text', content: 'hi' }] }
  expect(applySteerRequest([user], 'pending', 'later')).toEqual([user])
  const live: ChatMessage = { id: 'live', role: 'assistant', streaming: true, blocks: [] }
  const shown = applySteerRequest([user, live], 'pending', 'later')
  expect(dropPendingSteer(shown, 'later').map(message => message.id)).toEqual(['u', 'live'])
})
