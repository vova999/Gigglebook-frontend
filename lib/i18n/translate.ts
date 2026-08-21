/**
 * Translation, keyed by the English sentence itself.
 *
 * `t('Add photo')` — not `t('settings.avatar.add')`. Two reasons, both about
 * a codebase this size:
 *
 *  1. The call site still reads as English prose, so a page's copy can be
 *     reviewed by reading the page, not by cross-referencing a key file.
 *  2. A missing translation degrades to English instead of leaking
 *     `settings.avatar.add` onto the screen. Half-translated is survivable;
 *     a raw key is not.
 *
 * The cost is that two English strings that happen to be identical but need
 * different Vietnamese share one entry — `tc(context, source)` is the escape
 * hatch for those, the same way gettext's msgctxt is.
 *
 * Placeholders are named and braced: `t('Removed {name}', {name})`.
 */

import { DEFAULT_LOCALE, getLocale, type Locale } from './locale'
import { vi, viByContext } from './vi'

type Dictionary = {
  flat: Record<string, string>
  byContext: Record<string, Record<string, string>>
}

const DICTIONARIES: Record<Locale, Dictionary | null> = {
  en: null, // English *is* the source; there is nothing to look up.
  vi: { flat: vi, byContext: viByContext },
}

/**
 * Strings we were asked for and had no translation of. Dev-only, and exposed
 * on `window.__i18nMissing` so a gap spotted by looking at the app can be
 * listed without grepping for it.
 */
const missing = new Set<string>()

function recordMissing(source: string): void {
  if (process.env.NODE_ENV === 'production') return
  if (missing.has(source)) return
  missing.add(source)
  if (typeof window !== 'undefined') {
    ;(window as unknown as { __i18nMissing?: string[] }).__i18nMissing = [...missing]
  }
}

export type Params = Record<string, string | number | null | undefined>

function interpolate(text: string, params?: Params): string {
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = params[name]
    return value === undefined || value === null ? whole : String(value)
  })
}

/**
 * The English sentence, translated into the current language.
 *
 * Pass a locale explicitly only where one is already being threaded through
 * (chart renderers, date helpers); everywhere else the ambient one is right.
 */
export function t(source: string, params?: Params, locale: Locale = getLocale()): string {
  if (locale === DEFAULT_LOCALE) return interpolate(source, params)
  const hit = DICTIONARIES[locale]?.flat[source]
  if (hit === undefined) recordMissing(source)
  return interpolate(hit ?? source, params)
}

/**
 * Same, but disambiguated — for when one English word needs two different
 * Vietnamese ones: `tc('nav', 'Home')` vs `tc('place', 'Home')`.
 */
export function tc(
  context: string,
  source: string,
  params?: Params,
  locale: Locale = getLocale()
): string {
  if (locale === DEFAULT_LOCALE) return interpolate(source, params)
  const hit = DICTIONARIES[locale]?.byContext[context]?.[source]
  if (hit !== undefined) return interpolate(hit, params)
  return t(source, params, locale)
}
