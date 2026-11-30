import { expect, test } from 'bun:test'
import { attachmentRequest } from '../src/lib/attachmentRequest'

test('a stalled request times out even when the transport ignores abort', async () => {
  let signal: AbortSignal | undefined
  await expect(attachmentRequest(s => { signal = s; return new Promise(() => {}) }, undefined, 5)).rejects.toThrow('timed out')
  expect(signal?.aborted).toBe(true)
})

test('cancellation releases a pending response without waiting for the network', async () => {
  const controller = new AbortController()
  const pending = attachmentRequest(() => new Promise(() => {}), controller.signal)
  controller.abort()
  await expect(pending).rejects.toThrow('cancelled')
})

test('an already cancelled operation never starts a request', async () => {
  const controller = new AbortController()
  controller.abort()
  let started = false
  await expect(attachmentRequest(async () => { started = true }, controller.signal)).rejects.toThrow('cancelled')
  expect(started).toBe(false)
})
