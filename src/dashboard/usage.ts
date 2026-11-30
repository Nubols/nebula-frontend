export type UsageRange = 7 | 30 | 90

export interface UsageTotals {
  modelTurns: number
  inputTokens: number
  outputTokens: number
  cachedTokens: number
  reasoningTokens: number
  totalTokens: number
  estimatedCostMicrousd: number
  cacheSavingsMicrousd: number
}
export interface UsageSessionSummary extends UsageTotals {
  sessionId: string
  displayName: string
  lastOccurredAt: number
}
export interface UsageModelSummary extends UsageTotals {
  provider: string
  model: string
}
export interface UsageDaySummary extends UsageTotals { date: string }
export interface UsageModelDaySummary extends UsageDaySummary {
  provider: string
  model: string
}
export interface UsageCompleteness {
  measuredRequests: number
  missingUsageRequests: number
  subscriptionRequests: number
  unknownPricingRequests: number
  /** Where priced amounts came from. Absent on runtimes before cost sources. */
  reportedCostRequests?: number
  estimatedCostRequests?: number
  localRequests?: number
}

/** "2 reported by providers · 5 estimated from list prices · 1 local (free)", or "" when none are known. */
export function costSourceSummary(completeness: UsageCompleteness): string {
  const count = (value: number | undefined) => value ?? 0
  const parts: string[] = []
  if (count(completeness.reportedCostRequests)) parts.push(`${count(completeness.reportedCostRequests).toLocaleString()} reported by providers`)
  if (count(completeness.estimatedCostRequests)) parts.push(`${count(completeness.estimatedCostRequests).toLocaleString()} estimated from list prices`)
  if (count(completeness.localRequests)) parts.push(`${count(completeness.localRequests).toLocaleString()} local (free)`)
  return parts.join(' · ')
}
export interface SubscriptionUsage {
  provider: string
  requests: number
  measuredRequests: number
  missingUsageRequests: number
  inputTokens: number
  outputTokens: number
  cachedTokens: number
  totalTokens: number
}
export interface UsageSummary {
  subjectId?: string
  rangeDays: UsageRange
  scope: 'local' | 'personal'
  timezone: string
  currency: 'USD'
  totals: UsageTotals
  sessions: UsageSessionSummary[]
  models: UsageModelSummary[]
  timeline: UsageDaySummary[]
  modelTimeline: UsageModelDaySummary[]
  completeness?: UsageCompleteness
  subscriptions?: SubscriptionUsage[]
  claudeUsageWindows?: {
    id: 'five_hour' | 'seven_day'
    usedPercent?: number
    resetsAt: number
  }[]
}
/** Optional host-provided comparison: no organization or account identifiers. */
export interface UsageComparison {
  totals: UsageTotals
  members: (UsageTotals & { id: string; name: string })[]
}
export interface UsageSnapshot {
  personal: UsageSummary
  comparison?: UsageComparison | null
}
export interface UsageDataSource {
  /** Isolates cached snapshots when the host changes identity/runtime. */
  cacheKey: string
  load(days: UsageRange, signal?: AbortSignal): Promise<UsageSnapshot>
  loadOverview?: (signal?: AbortSignal) => Promise<PersonalDashboardOverview>
  clear?: () => Promise<void>
}
export interface PersonalDashboardOverview {
  activeRuns: number
  sessions: number
  connectedProviders: string[]
  /** Existing sessions that the host can open; retained deleted sessions remain statistics only. */
  availableSessionIds?: string[]
}
