interface Props { data: Record<string, unknown> }

const n = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : 0

export function ConfigurationSnapshot({ data }: Props) {
  const flags = [
    ['auto_compact', 'Auto compact', 'auto_compact_tokens'],
    ['hooks', 'Hooks'],
    ['token_budget_enabled', 'Token budget', 'token_budget_tokens'],
    ['scroll_chat_on_turn_end', 'Scroll chat on turn end'],
    ['conversation_screen', 'Full conversation screen'],
  ]
  return <dl className="space-y-1 px-3 pb-3 text-[var(--color-text-secondary)]">
    {flags.map(([key, label, amount]) => <div key={key} className="flex justify-between gap-4">
      <dt>{label}</dt><dd>{data[key] ? 'Enabled' : 'Disabled'}
        {data[key] && amount ? ` · ${n(data[amount]).toLocaleString()} tokens` : ''}</dd>
    </div>)}
  </dl>
}

export function UsageSnapshot({ data }: Props) {
  const daily = Array.isArray(data.daily) ? data.daily as Record<string, unknown>[] : []
  const costs = data.costs === true
  const sum = (key: string) => daily.reduce((total, day) => total + n(day[key]), 0)
  const value = (day: Record<string, unknown>) => n(day[costs ? 'estimated_api_cost' : 'tokens'])
  const peak = Math.max(0, ...daily.map(value))
  const money = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: String(data.currency ?? 'USD'), maximumFractionDigits: 4 }).format(amount)
  const unknown = sum(costs ? 'unknown_pricing_requests' : 'missing_usage_requests')
  const subscription = sum('subscription_requests')
  return <div className="space-y-2 px-3 pb-3 text-[var(--color-text-secondary)]">
    <p>{costs ? 'Estimated API costs' : 'Measured tokens'} · last {n(data.days)} days · all sessions</p>
    <p>{costs ? sum('priced_requests') ? money(sum('estimated_api_cost')) : 'Unknown · no priced requests'
      : `${sum('tokens').toLocaleString()} tokens · ${sum('input').toLocaleString()} in · ${sum('output').toLocaleString()} out · ${sum('cached').toLocaleString()} cached`}</p>
    <div className="max-h-72 overflow-auto space-y-1" aria-label="Daily usage">
      {daily.map(day => {
        const partial = n(day[costs ? 'unknown_pricing_requests' : 'missing_usage_requests']) > 0
        const plan = costs && n(day.subscription_requests) > 0
        const date = String(day.date ?? '')
        const label = /^\d{4}-\d{2}-\d{2}$/.test(date)
          ? new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: '2-digit', ...(date.slice(0, 4) !== String(new Date().getFullYear()) ? { year: '2-digit' as const } : {}) }) : date
        return <div key={date} className="flex items-center gap-3" aria-label={date}>
          <span className="w-20 shrink-0 text-[var(--color-text-subtle)]">{label}</span>
          <div className="flex-1"><div className="h-1 rounded bg-[var(--color-status-info)]" style={{ width: `${peak > 0 ? value(day) / peak * 100 : 0}%` }} /></div>
          <span className="min-w-20 text-right tabular-nums">{costs ? n(day.priced_requests) > 0 || !partial && !plan ? money(value(day)) : 'unknown' : value(day).toLocaleString()}
            <span className="text-[var(--color-text-subtle)]">{partial ? '*' : ''}{plan ? 'º' : ''}</span>
          </span>
        </div>
      })}
    </div>
    <p className="text-[var(--color-text-subtle)]">Daily {costs ? 'estimated API cost' : 'measured tokens'} · peak {costs ? money(peak) : peak.toLocaleString()}</p>
    {unknown > 0 && <p className="text-[var(--color-text-subtle)]">* Includes requests with unknown usage/pricing</p>}
    {costs && subscription > 0 && <p className="text-[var(--color-text-subtle)]">º Subscription quotas excluded</p>}
    {n(data.undated_legacy_requests) > 0 && <p className="text-[var(--color-text-subtle)]">{n(data.undated_legacy_requests)} undated historical requests excluded</p>}
  </div>
}
