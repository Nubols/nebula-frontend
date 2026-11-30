import { useMemo, useSyncExternalStore } from 'react'

/** A browser URL is leased by committed subscribers, never by render. */
export function createObjectUrlStore(blob: Blob | null) {
  let url: string | null = null
  const listeners = new Set<() => void>()
  return {
    getSnapshot: () => url,
    subscribe(listener: () => void) {
      if (blob && listeners.size === 0) url = URL.createObjectURL(blob)
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0 && url !== null) {
          URL.revokeObjectURL(url)
          url = null
        }
      }
    },
  }
}

const serverSnapshot = () => null

export function useObjectUrl(blob: Blob | null) {
  const store = useMemo(() => createObjectUrlStore(blob), [blob])
  return useSyncExternalStore(store.subscribe, store.getSnapshot, serverSnapshot)
}
