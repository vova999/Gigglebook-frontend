import { describe, expect, it } from 'vitest'
import { MATCH_ALL, buildSearchParams } from '@/lib/api/search'

const build = (over: Partial<Parameters<typeof buildSearchParams>[0]> = {}) =>
  buildSearchParams({
    query: '',
    entityType: 'all',
    sortBy: 'relevance',
    page: 1,
    pageSize: 20,
    mode: 'param',
    ...over,
  })

describe('buildSearchParams', () => {
  it('asks for everything when the box is blank', () => {
    // The API answers 422 to an empty query ("Shorter than minimum length 1"),
    // so browsing has to go out as the index's match-all.
    expect(build().get('query')).toBe(MATCH_ALL)
  })

  it('treats whitespace as blank', () => {
    expect(build({ query: '   ' }).get('query')).toBe(MATCH_ALL)
  })

  it('sends a real query untouched', () => {
    expect(build({ query: 'nguyen' }).get('query')).toBe('nguyen')
  })

  it('still filters by type while browsing', () => {
    const params = build({ entityType: 'person' })
    expect(params.get('query')).toBe(MATCH_ALL)
    expect(params.get('type')).toBe('person')
  })

  it('folds the type into the query for older servers', () => {
    expect(build({ entityType: 'person', mode: 'query' }).get('query')).toBe(
      `${MATCH_ALL} (type:person)`
    )
    expect(build({ entityType: 'person', mode: 'query' }).get('type')).toBeNull()
  })

  it('leaves the type out entirely when browsing all types', () => {
    expect(build({ entityType: 'all' }).get('type')).toBeNull()
  })

  it('carries sort and paging, which the match-all honours too', () => {
    const params = build({ sortBy: 'change', page: 3 })
    expect(params.get('sort')).toBe('-change')
    expect(params.get('page')).toBe('3')
    expect(params.get('pagesize')).toBe('20')
  })

  it('omits sort when ranking by relevance', () => {
    expect(build({ sortBy: 'relevance' }).get('sort')).toBeNull()
  })
})
