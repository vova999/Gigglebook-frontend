/**
 * Which language the app is speaking, in one place.
 *
 * There is no translation framework here yet — Settings offers English and
 * says Tiếng Việt is on its way. What there *is* is a habit of writing both
 * languages into the same string ("Add son / con trai"), which is not
 * bilingualism: it is the app talking to itself twice, and it doubles the
 * length of every label on the smallest surfaces we have (a chart card is
 * 132px wide).
 *
 * So the rule is: **one language at a time, chosen here.** A copy table keyed
 * by `Locale` is enough for that, and it is also the seam a real i18n library
 * would slot into later — the call sites already ask "what language are we
 * in?" instead of hard-coding an answer.
 */

export type Locale = 'en' | 'vi'

export const DEFAULT_LOCALE: Locale = 'en'

/** Locales the UI is actually translated into today. */
export const SUPPORTED_LOCALES: Locale[] = ['en']

const STORAGE_KEY = 'locale'

const isLocale = (value: unknown): value is Locale => value === 'en' || value === 'vi'

/**
 * The language to render in. Reads the stored preference, but never returns a
 * locale we have no copy for — a half-translated UI is worse than an
 * untranslated one, so an unsupported preference falls back to English until
 * its table is filled in.
 */
export function getLocale(): Locale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (isLocale(saved) && SUPPORTED_LOCALES.includes(saved)) return saved
  } catch {
    // Private mode / storage disabled — English is a fine answer.
  }
  return DEFAULT_LOCALE
}

export function setLocale(locale: Locale): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    // Nothing to do — the preference simply doesn't persist.
  }
}

/** Pick this locale's entry from a copy table, falling back to English. */
export function pick<T>(table: Record<Locale, T>, locale: Locale = getLocale()): T {
  return table[locale] ?? table[DEFAULT_LOCALE]
}
