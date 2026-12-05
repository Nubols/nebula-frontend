import { expect, test } from 'bun:test'
import { applyLiveContent, applySteeredEvent, applySteerRequest, chatMessagesFromHistory, dropPendingSteer, type ChatMessage } from '../src/hooks/useChat'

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

test('text that arrives before the turn takes a steer stays above the message', () => {
  const user: ChatMessage = { id: 'u', role: 'user', blocks: [{ type: 'text', content: 'essay' }] }
  const live: ChatMessage = { id: 'live', role: 'assistant', streaming: true, blocks: [{ type: 'text', content: 'Many people' }] }
  let messages = applySteerRequest([user, live], 'pending', 'stop for a sec')
  messages = applyLiveContent(messages, 'live', { type: 'text', content: ' report their best th' })
  expect(messages[1].blocks).toEqual([{ type: 'text', content: 'Many people report their best th' }])
  expect(messages[3]).toMatchObject({ id: 'live', blocks: [] })
  messages = applySteeredEvent(messages, 'live', { role: 'user', content: 'stop for a sec', steered: true })
  messages = applyLiveContent(messages, 'live', { type: 'text', content: 'Stopped.' })
  expect(messages.map(message => message.role)).toEqual(['user', 'assistant', 'user', 'assistant'])
  expect(messages[1].blocks).toEqual([{ type: 'text', content: 'Many people report their best th' }])
  expect(messages[3].blocks).toEqual([{ type: 'text', content: 'Stopped.' }])
})

test('a steer before any text leaves no blank bubble once confirmed', () => {
  const user: ChatMessage = { id: 'u', role: 'user', blocks: [{ type: 'text', content: 'hi' }] }
  const live: ChatMessage = { id: 'live', role: 'assistant', streaming: true, blocks: [] }
  const shown = applySteerRequest([user, live], 'pending', 'wait')
  expect(shown.map(message => message.role)).toEqual(['user', 'assistant', 'user', 'assistant'])
  const confirmed = applySteeredEvent(shown, 'live', { role: 'user', content: 'wait', steered: true })
  expect(confirmed.map(message => message.id)).toEqual(['u', 'pending', 'live'])
})
