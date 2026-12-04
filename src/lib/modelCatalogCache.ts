import type { ModelInfo } from './api'

/**
 * The last model list and default model this host saw, so the composer shows
 * the user's model while the workspace loads instead of a "configure your
 * provider" prompt. Only catalog metadata is stored, never credentials.
 */
export const MODEL_CATALOG_KEY = 'nubols.model-catalog.v1'
const MAX_MODELS = 500

export interface CachedModelCatalog {
  models: ModelInfo[]
  defaultModel: string
}

const EMPTY: CachedModelCatalog = { models: [], defaultModel: '' }

export function readModelCatalogCache(storage: Pick<Storage, 'getItem'>): CachedModelCatalog {
  try {
    const value = JSON.parse(storage.getItem(MODEL_CATALOG_KEY) ?? 'null')
    if (!value || typeof value !== 'object' || !Array.isArray(value.models)) return EMPTY
    const models = (value.models as unknown[])
      .filter((model): model is ModelInfo => !!model && typeof model === 'object' && typeof (model as ModelInfo).slug === 'string')
      .slice(0, MAX_MODELS)
    return { models, defaultModel: typeof value.defaultModel === 'string' ? value.defaultModel.slice(0, 200) : '' }
  } catch {
    return EMPTY
  }
}

export function saveModelCatalogCache(storage: Pick<Storage, 'setItem'>, catalog: CachedModelCatalog): void {
  try {
    storage.setItem(MODEL_CATALOG_KEY, JSON.stringify({ models: catalog.models.slice(0, MAX_MODELS), defaultModel: catalog.defaultModel }))
  } catch { /* storage full or unavailable: the cache is only a loading aid */ }
}
