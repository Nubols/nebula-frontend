import type { ModelInfo } from '#nubols/lib/api'

export function shortModelName(model: string): string {
  if (!model) return 'Default model'
  const slash = model.lastIndexOf('/')
  return slash >= 0 ? model.slice(slash + 1) : model
}

/** A model's catalog name (Claude Opus 5.5), falling back to its trimmed ID. */
export function modelDisplayName(models: Array<Pick<ModelInfo, 'slug' | 'display_name'>>, slug: string): string {
  const name = models.find(model => model.slug === slug)?.display_name?.trim()
  return name || shortModelName(slug)
}

export function effortLabel(effort: string): string {
  if (!effort) return 'Default'
  return effort === 'xhigh' ? 'XHigh' : effort[0].toUpperCase() + effort.slice(1)
}

export function modelForSlug(models: ModelInfo[], slug: string): ModelInfo | undefined {
  return models.find(model => model.slug === slug)
}

// Pickers show a search field once a catalog is long enough to scan slowly.
export const MODEL_SEARCH_THRESHOLD = 8

// Every whitespace-separated term must appear in the model's name, slug or
// provider, ignoring case. "opencode kimi" matches opencode-go/kimi-k2.6.
export function filterModels(models: ModelInfo[], query: string): ModelInfo[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (terms.length === 0) return models
  return models.filter(model => {
    const haystack = [model.display_name, model.slug, model.provider, model.provider?.replace(/-/g, ' ')]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return terms.every(term => haystack.includes(term))
  })
}

export function securityModeLabel(mode: string) {
  if (mode === 'sandbox') return 'Sandbox'
  if (mode === 'full') return 'Full access'
  return 'Default'
}
