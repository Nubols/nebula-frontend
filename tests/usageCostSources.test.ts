import { expect, test } from 'bun:test'
import { costSourceSummary } from '../src/dashboard/usage'

test('cost sources name where priced amounts came from', () => {
  const base = { measuredRequests: 8, missingUsageRequests: 0, subscriptionRequests: 0, unknownPricingRequests: 0 }
  expect(costSourceSummary(base)).toBe('')
  expect(costSourceSummary({ ...base, reportedCostRequests: 2, estimatedCostRequests: 5, localRequests: 1 }))
    .toBe('2 reported by providers · 5 estimated from list prices · 1 local (free)')
  expect(costSourceSummary({ ...base, localRequests: 3 })).toBe('3 local (free)')
})
