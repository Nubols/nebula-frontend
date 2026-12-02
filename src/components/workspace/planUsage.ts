import type { PlanWindow } from '#nubols/lib/api'

/** Subscription providers whose plans have usage windows, in menu order. */
export const PLAN_PROVIDERS: Array<{ id: string; name: string }> = [
  { id: 'claude-agent', name: 'Claude Code' },
  { id: 'codex', name: 'Codex' },
  { id: 'opencode-go', name: 'OpenCode Go' },
]

export function planWindowLabel(window: Pick<PlanWindow, 'id' | 'windowMinutes'>): string {
  if (window.id === 'five_hour') return '5-hour window'
  if (window.id === 'seven_day') return 'Weekly window'
  const minutes = window.windowMinutes ?? Number.parseInt(window.id, 10)
  if (!Number.isFinite(minutes) || minutes <= 0) return 'Usage window'
  if (minutes % 1440 === 0) return `${minutes / 1440}-day window`
  if (minutes % 60 === 0) return `${minutes / 60}-hour window`
  return `${minutes}-minute window`
}
