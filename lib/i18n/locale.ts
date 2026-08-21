/**
 * Which language the app is speaking, in one place.
 *
 * The rule this file has always enforced is **one language at a time**: a
 * label reads "Add son" or "Thêm con trai", never both stacked on a card
 * 132px wide. What changed is that Vietnamese is now a language we can
 * actually answer in — see lib/i18n/translate.ts for the copy itself.
 *
 * The locale lives in a module variable, not in localStorage directly, for
 * one reason: the server renders in `DEFAULT_LOCALE`, so the browser's FIRST
 * render must too or hydration mismatches. `LocaleProvider` reads the stored
 * preference after mount and calls `setLocale`, which flips this variable and
 * remounts the tree. Everything downstream — React components and plain
 * modules alike — just asks `getLocale()`.
 */

export type Locale = 'en' | 'vi'

export const DEFAULT_LOCALE: Locale = 'en'

/** Locales the UI is actually translated into today. */
export const SUPPORTED_LOCALES: Locale[] = ['en', 'vi']

/** What each locale calls itself, for a language picker. */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  vi: 'Tiếng Việt',
}

/** BCP 47 tags, for `<html lang>` and `Intl` formatters. */
export const LOCALE_TAGS: Record<Locale, string> = {
  en: 'en',
  vi: 'vi-VN',
}

const STORAGE_KEY = 'locale'

export const isLocale = (value: unknown): value is Locale => value === 'en' || value === 'vi'

/**
 * The current language. Never reads storage: on the server and during
 * hydration this is `DEFAULT_LOCALE`, and it only moves when `setLocale` says
 * so — which is what keeps server and client markup identical.
 */
let current: Locale = DEFAULT_LOCALE

export function getLocale(): Locale {
  return current
}

/** The stored preference, or null when there isn't a usable one. */
export function readStoredLocale(): Locale | null {
  if (typeof window === 'undefined') return null
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (isLocale(saved) && SUPPORTED_LOCALES.includes(saved)) return saved
  } catch {
    // Private mode / storage disabled — English is a fine answer.
  }
  return null
}

type Listener = (locale: Locale) => void
const listeners = new Set<Listener>()

/** Subscribe to language changes (used by LocaleProvider). */
export function onLocaleChange(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * Switch languages: remember the choice, then tell everyone. `persist: false`
 * is for restoring the stored preference on mount — there is nothing new to
 * write back.
 */
export function setLocale(locale: Locale, { persist = true }: { persist?: boolean } = {}): void {
  if (!SUPPORTED_LOCALES.includes(locale)) return
  const changed = current !== locale
  current = locale

  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, locale)
    } catch {
      // Nothing to do — the preference simply doesn't persist.
    }
  }
  if (typeof document !== 'undefined') document.documentElement.lang = LOCALE_TAGS[locale]
  if (changed) listeners.forEach((listener) => listener(locale))
}

/** Pick this locale's entry from a copy table, falling back to English. */
export function pick<T>(table: Record<Locale, T>, locale: Locale = getLocale()): T {
  return table[locale] ?? table[DEFAULT_LOCALE]
}
