/**
 * Locale Context
 * Holds the chosen language and re-renders the app when it changes.
 */

'use client'

import * as React from 'react'
import {
  DEFAULT_LOCALE,
  getLocale,
  LOCALE_TAGS,
  readStoredLocale,
  setLocale as applyLocale,
  SUPPORTED_LOCALES,
  type Locale,
} from '@/lib/i18n/locale'

interface LocaleContextType {
  locale: Locale
  setLocale: (locale: Locale) => void
  locales: Locale[]
}

const LocaleContext = React.createContext<LocaleContextType | undefined>(undefined)

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  // Starts English on purpose. The server rendered English, so the first
  // client render must be English too; the stored preference is applied one
  // effect later, when React is no longer comparing markup.
  const [locale, setLocaleState] = React.useState<Locale>(DEFAULT_LOCALE)

  React.useEffect(() => {
    const stored = readStoredLocale()
    if (stored && stored !== getLocale()) {
      applyLocale(stored, { persist: false })
      setLocaleState(stored)
    } else {
      document.documentElement.lang = LOCALE_TAGS[getLocale()]
    }
  }, [])

  const setLocale = React.useCallback((next: Locale) => {
    applyLocale(next)
    setLocaleState(next)
  }, [])

  const value = React.useMemo(
    () => ({ locale, setLocale, locales: SUPPORTED_LOCALES }),
    [locale, setLocale]
  )

  // The key is the point. Most copy is translated by `t()`, a plain function
  // that reads the module-level locale rather than a hook — it has to be, or
  // every date helper and chart renderer in lib/ would need a React context.
  // That means changing language cannot re-render the tree by itself; keying
  // the subtree on the locale remounts it, and every string is asked again.
  // Language switching is rare enough that losing local component state is
  // the right trade for never showing a half-translated screen.
  return (
    <LocaleContext.Provider value={value}>
      <React.Fragment key={locale}>{children}</React.Fragment>
    </LocaleContext.Provider>
  )
}

export function useLocale() {
  const context = React.useContext(LocaleContext)
  if (context === undefined) {
    throw new Error('useLocale must be used within a LocaleProvider')
  }
  return context
}
