import { expect, test } from 'bun:test'
import { MODEL_CATALOG_KEY, readModelCatalogCache, saveModelCatalogCache } from '../src/lib/modelCatalogCache'

const memory = () => {
  const values = new Map<string, string>()
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) } }
}

test('the last model catalog survives a restart', () => {
  const storage = memory()
  expect(readModelCatalogCache(storage)).toEqual({ models: [], defaultModel: '' })
  saveModelCatalogCache(storage, { models: [{ slug: 'claude-opus-5-5', provider: 'anthropic' } as never], defaultModel: 'claude-opus-5-5' })
  expect(readModelCatalogCache(storage)).toEqual({ models: [{ slug: 'claude-opus-5-5', provider: 'anthropic' } as never], defaultModel: 'claude-opus-5-5' })
})

test('a corrupt or foreign cache is ignored', () => {
  const storage = memory()
  storage.setItem(MODEL_CATALOG_KEY, '{not json')
  expect(readModelCatalogCache(storage).models).toEqual([])
  storage.setItem(MODEL_CATALOG_KEY, JSON.stringify({ models: [{ name: 'no slug' }, 3, { slug: 'ok' }], defaultModel: 7 }))
  expect(readModelCatalogCache(storage)).toEqual({ models: [{ slug: 'ok' } as never], defaultModel: '' })
})
