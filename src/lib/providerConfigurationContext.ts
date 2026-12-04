import { createContext } from 'react'

export const ProviderConfigurationContext = createContext<(() => void) | null>(null)

/**
 * True until the runtime's model catalog has answered once. An empty model
 * list then means "not known yet", not "no provider configured".
 */
export const ModelCatalogPendingContext = createContext(false)
