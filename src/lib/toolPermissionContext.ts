import { createContext } from 'react'
import type { ToolCallBlock } from '../hooks/useChat'

export const ToolPermissionContext = createContext<ToolCallBlock | null>(null)
