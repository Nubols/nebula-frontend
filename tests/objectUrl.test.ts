import { afterEach, expect, mock, test } from 'bun:test'
import { createObjectUrlStore } from '../src/lib/objectUrl'

const create = URL.createObjectURL
const revoke = URL.revokeObjectURL
afterEach(() => { URL.createObjectURL = create; URL.revokeObjectURL = revoke })

test('object URLs are leased only while committed subscribers exist, including effect replay', () => {
  const make = mock(() => `blob:test-${make.mock.calls.length}`)
  const release = mock(() => {})
  URL.createObjectURL = make
  URL.revokeObjectURL = release
  const store = createObjectUrlStore(new Blob(['image']))
  expect(store.getSnapshot()).toBeNull()
  expect(make).not.toHaveBeenCalled()
  const leave = store.subscribe(() => {})
  const url = store.getSnapshot()
  expect(url).toBe('blob:test-1')
  const leaveSecond = store.subscribe(() => {})
  leave()
  expect(store.getSnapshot()).toBe(url)
  expect(release).not.toHaveBeenCalled()
  leaveSecond()
  expect(store.getSnapshot()).toBeNull()
  expect(release).toHaveBeenCalledWith(url)
  const replayCleanup = store.subscribe(() => {})
  expect(store.getSnapshot()).not.toBe(url)
  replayCleanup()
  expect(release).toHaveBeenCalledTimes(2)
})

test('non-image previews do not allocate browser resources', () => {
  const make = mock(() => 'unexpected')
  URL.createObjectURL = make
  const store = createObjectUrlStore(null)
  const cleanup = store.subscribe(() => {})
  expect(store.getSnapshot()).toBeNull()
  cleanup()
  expect(make).not.toHaveBeenCalled()
})
