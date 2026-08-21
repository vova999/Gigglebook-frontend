/**
 * The app's language, in one import.
 *
 *   import { t } from '@/lib/i18n'
 *   <Button>{t('Save')}</Button>
 *
 * `t` is a plain function, not a hook, so lib/ modules and chart renderers
 * can speak Vietnamese too. React re-renders on a language change because
 * `LocaleProvider` remounts its subtree (contexts/locale-context.tsx).
 */

export { t, tc, type Params } from './translate'
export {
  DEFAULT_LOCALE,
  getLocale,
  isLocale,
  LOCALE_NAMES,
  LOCALE_TAGS,
  pick,
  readStoredLocale,
  setLocale,
  SUPPORTED_LOCALES,
  type Locale,
} from './locale'
