/**
 * Which pages belong to ONE family, and which span all of them.
 *
 * The app has two kinds of surface (docs/MULTI_TREE_DESIGN.md):
 *
 *  · merged  — Home, feed, lịch giỗ. They read every signed-in family at
 *    once, so there is nothing to "switch"; showing a family selector here
 *    is at best inert and at worst a lie.
 *  · scoped  — tree, people, map, photos, search, and every record page. The
 *    trees are separate databases; these must render exactly one. The selector
 *    belongs HERE, in the page header, where switching visibly changes what
 *    you're looking at.
 *
 * Search is scoped, not merged: switching families is a hard context switch
 * (§4 of the design doc), so a query answers "who is in THIS family" and the
 * selector above the results is how you ask the same question of another.
 *
 * Family is a property of the page you're on, not a hidden global mode.
 */

export type FamilyScope = 'merged' | 'scoped' | 'account'

/** Pages that read every family at once. */
const MERGED = new Set(['/home', '/feed', '/lich-gio'])

/** Account-level pages: no family context at all. */
const ACCOUNT = new Set(['/login', '/profile', '/settings', '/invite', '/reset', '/family'])

/** First path segment, tolerant of query strings and hashes. */
function sectionOf(pathname: string): string {
  const clean = (pathname || '').split(/[?#]/)[0] ?? ''
  return `/${clean.split('/')[1] ?? ''}`
}

export function scopeOf(pathname: string): FamilyScope {
  const section = sectionOf(pathname)
  if (MERGED.has(section)) return 'merged'
  if (ACCOUNT.has(section)) return 'account'
  return 'scoped'
}

/**
 * Human label for the section a scoped page belongs to, in English — it is
 * the translation KEY, and the header that renders it calls `t()` (see
 * components/layout/family-scope.tsx). Returning translated text here would
 * bake in whatever language was current when the module first ran.
 */
export function sectionLabel(pathname: string): string {
  const section = sectionOf(pathname)
  const LABELS: Record<string, string> = {
    '/tree': 'Family tree',
    '/people': 'People',
    '/search': 'Search',
    '/map': 'Places',
    '/media': 'Photos',
    '/events': 'Events',
    '/families': 'Families',
    '/places': 'Places',
    '/sources': 'Sources',
    '/citations': 'Citations',
    '/repositories': 'Repositories',
    '/notes': 'Notes',
    '/blog': 'Blog',
    '/charts': 'Charts',
    '/tasks': 'Tasks',
    '/export': 'Export',
  }
  return LABELS[section] ?? 'This family'
}
