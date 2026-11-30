/** Bound the complete operation, including reading a stalled response body. */
export async function attachmentRequest<T>(task: (signal: AbortSignal) => Promise<T>, parent?: AbortSignal, timeoutMs = 30_000): Promise<T> {
  const controller = new AbortController()
  const cancel = () => controller.abort(new Error('Attachment update cancelled.'))
  if (parent?.aborted) cancel()
  parent?.addEventListener('abort', cancel, { once: true })
  const timer = setTimeout(() => controller.abort(new Error('Attachment update timed out. Please try again.')), timeoutMs)
  let onAbort: () => void = () => {}
  try {
    controller.signal.throwIfAborted()
    const aborted = new Promise<never>((_, reject) => {
      onAbort = () => reject(controller.signal.reason)
      controller.signal.addEventListener('abort', onAbort, { once: true })
    })
    return await Promise.race([task(controller.signal), aborted])
  } finally {
    clearTimeout(timer)
    parent?.removeEventListener('abort', cancel)
    controller.signal.removeEventListener('abort', onAbort)
  }
}
