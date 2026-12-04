/** Groups /usage daily rows into chart columns. */

const n = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : 0

export interface UsageBucket {
  key: string
  label: string
  /** Short label for the axis. */
  tick: string
  tokens: number
  input: number
  output: number
  cached: number
  cost: number
  requests: number
  pricedRequests: number
  unknownUsage: number
  unknownPricing: number
  subscription: number
  /** Plan (subscription) requests at API list prices: not billed, shown as an estimate. */
  planCost: number
  planPriced: number
}

const parseDay = (date: string) => new Date(date + 'T12:00:00')
const sameYear = (date: Date) => date.getFullYear() === new Date().getFullYear()
export const dayLabel = (date: Date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(sameYear(date) ? {} : { year: 'numeric' as const }) })

/**
 * Days are shown one column each up to 45 days; longer ranges fold into weeks,
 * then months, so a column never gets thinner than a few pixels.
 */
export function usageBuckets(daily: Record<string, unknown>[]): UsageBucket[] {
  const days = daily.filter(day => /^\d{4}-\d{2}-\d{2}$/.test(String(day.date ?? '')))
  const unit = days.length <= 45 ? 'day' : days.length <= 200 ? 'week' : 'month'
  const buckets: UsageBucket[] = []
  days.forEach((day, index) => {
    const date = parseDay(String(day.date))
    const key = unit === 'day' ? String(day.date) : unit === 'week' ? `w${Math.floor(index / 7)}` : String(day.date).slice(0, 7)
    let bucket = buckets[buckets.length - 1]
    if (!bucket || bucket.key !== key) {
      const tick = unit === 'month'
        ? date.toLocaleDateString('en-US', { month: 'short', ...(sameYear(date) ? {} : { year: '2-digit' as const }) })
        : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      bucket = {
        key, tick,
        label: unit === 'month' ? date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : dayLabel(date),
        tokens: 0, input: 0, output: 0, cached: 0, cost: 0, requests: 0, pricedRequests: 0, unknownUsage: 0, unknownPricing: 0, subscription: 0, planCost: 0, planPriced: 0,
      }
      buckets.push(bucket)
    } else if (unit === 'week') {
      bucket.label = `${bucket.label.split(' – ')[0]} – ${dayLabel(date)}`
    }
    bucket.tokens += n(day.tokens)
    bucket.input += n(day.input)
    bucket.output += n(day.output)
    bucket.cached += n(day.cached)
    bucket.cost += n(day.estimated_api_cost)
    bucket.requests += n(day.requests)
    bucket.pricedRequests += n(day.priced_requests)
    bucket.unknownUsage += n(day.missing_usage_requests)
    bucket.unknownPricing += n(day.unknown_pricing_requests)
    bucket.subscription += n(day.subscription_requests)
    bucket.planCost += n(day.plan_api_cost)
    bucket.planPriced += n(day.plan_priced_requests)
  })
  return buckets
}

/** A round axis maximum: 1, 2, 2.5 or 5 times a power of ten. */
export function niceMax(peak: number): number {
  if (peak <= 0) return 1
  const magnitude = 10 ** Math.floor(Math.log10(peak))
  return ([1, 2, 2.5, 5, 10].map(step => step * magnitude).find(value => value >= peak) ?? 10 * magnitude)
}

