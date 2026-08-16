/**
 * Shapes returned by GET /api/search/.
 *
 * Search runs against the ACTIVE family only (docs/MULTI_TREE_DESIGN.md §4):
 * switching families is a hard context switch, so a query never fans out to
 * the other signed-in houses. The request itself goes through `apiClient`,
 * which carries the active family's token — there is no per-house fetch here.
 */

import { apiClient } from './client'

/** One hit from GET /api/search/ — the full object is embedded per hit. */
export interface SearchHit {
  handle: string
  object_type: string
  score?: number
  object: {
    handle?: string
    gramps_id?: string
    title?: string
    desc?: string
    page?: string
    name?: { value?: string } | string
    text?: { string?: string }
    type?: { string?: string } | string
    profile?: {
      name_given?: string
      name_surname?: string
      name?: string
      type?: string
      date?: string
      place_name?: string
      place?: string
      birth?: { date?: string; place_name?: string }
      death?: { date?: string; place_name?: string }
      father?: { name_given?: string; name_surname?: string }
      mother?: { name_given?: string; name_surname?: string }
    }
  }
}

export interface SearchPage {
  hits: SearchHit[]
  /**
   * How many records match, or `null` when the server did not say.
   *
   * The count comes from the `X-Total-Count` header. Stock gramps-web-api
   * always sends it, but a reverse proxy that strips it leaves us guessing —
   * and guessing "the page length" would have the UI announce a page of 20 as
   * the whole tree and hide the pagination that would prove otherwise. `null`
   * means unknown, which callers can say honestly.
   */
  totalCount: number | null
}

/**
 * An empty box means "show me everything", but the API rejects an empty query
 * outright (422, "query: Shorter than minimum length 1"). `*` is the index's
 * match-all — it honours the type filter, the sort and paging exactly like a
 * real query does, so browsing is the same code path as searching.
 */
export const MATCH_ALL = '*'

/**
 * The query string for GET /api/search/.
 *
 * `mode` is how the server wants the type filter: newer Gramps Web (sifts
 * index) takes a `type=` param; older ones want it inside the query itself
 * and answer 422 to the param.
 */
export function buildSearchParams(opts: {
  query: string
  entityType: string
  sortBy: string
  page: number
  pageSize: number
  mode: 'param' | 'query'
}): URLSearchParams {
  const { query, entityType, sortBy, page, pageSize, mode } = opts
  const term = query.trim() || MATCH_ALL
  const typed = entityType !== 'all'
  const params = new URLSearchParams({
    query: typed && mode === 'query' ? `${term} (type:${entityType})` : term,
    locale: 'en',
    profile: 'all',
    page: String(page),
    pagesize: String(pageSize),
  })
  if (typed && mode === 'param') params.set('type', entityType)
  if (sortBy === 'change') params.set('sort', '-change')
  return params
}

// Which spelling of the type filter this server accepts. Learned once from a
// 422 and remembered for the session — see `searchPage`.
let typeFilterMode: 'param' | 'query' = 'param'

/**
 * One page of GET /api/search/, with the server's type-filter dialect
 * negotiated for you.
 *
 * Every search in the app goes through here. It used to be private to the
 * search page, so the "add a person" duplicate check — which hand-built its
 * own params with a bare `type=person` — simply stopped working against an
 * older server: the 422 came back as `{error, code}` rather than an
 * exception, the caller read it as zero matches, and the "Already in the
 * tree?" warning silently never appeared while someone added a twin.
 */
export async function searchPage(opts: {
  query: string
  entityType: string
  sortBy?: string
  page: number
  pageSize: number
}): Promise<SearchPage> {
  const attempt = (mode: 'param' | 'query') =>
    apiClient.get<SearchHit[]>(
      `/api/search/?${buildSearchParams({
        query: opts.query,
        entityType: opts.entityType,
        sortBy: opts.sortBy ?? 'relevance',
        page: opts.page,
        pageSize: opts.pageSize,
        mode,
      }).toString()}`
    )

  // Read the mode ONCE, before the await, and judge the reply against the
  // mode that produced it. Re-reading the module variable afterwards means a
  // concurrent search that already flipped it makes this one skip its own
  // retry and throw "Search failed" — and concurrent searches are the norm
  // here, since the debounced search page starts a new request without
  // aborting the last.
  const mode = typeFilterMode
  let response = await attempt(mode)
  // Older servers (whoosh index) reject the `type=` param outright; they want
  // the filter inside the query. Both accept the `*` match-all, so only the
  // typed request can land here.
  if (opts.entityType !== 'all' && mode === 'param' && 'code' in response && response.code === 422) {
    typeFilterMode = 'query'
    response = await attempt('query')
  }

  if (!('data' in response) || !Array.isArray(response.data)) {
    throw new Error(('error' in response && response.error) || 'Search failed')
  }
  return {
    hits: response.data,
    totalCount:
      'totalCount' in response && typeof response.totalCount === 'number'
        ? response.totalCount
        : null,
  }
}
