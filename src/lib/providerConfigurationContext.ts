import { createContext } from 'react'

export const ProviderConfigurationContext = createContext<(() => void) | null>(null)
