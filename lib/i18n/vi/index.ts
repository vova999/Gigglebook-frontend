/**
 * Vietnamese copy, keyed by the English sentence it replaces.
 *
 * Split by the part of the app the string belongs to, purely so a translator
 * can work a screen at a time. The merge below is flat: at runtime there is
 * one table, and a key is a key wherever it was written.
 *
 * House style, as far as one exists:
 *  · "gia đình" for a family in the everyday sense, "dòng họ" for the house
 *    as a lineage; the app's own noun for a tree is "gia phả".
 *  · Address the reader as the app already does in English — direct, warm,
 *    no honorific inflation ("bạn", not "quý khách").
 *  · Keep the em dashes and ellipses; they are load-bearing punctuation in
 *    this app's voice.
 */

import { common } from './common'
import { nav } from './nav'
import { auth } from './auth'
import { home } from './home'
import { people } from './people'
import { records } from './records'
import { tree } from './tree'
import { forms } from './forms'
import { settings } from './settings'
import { errors } from './errors'
import { chi } from './chi'

export const vi: Record<string, string> = {
  ...common,
  ...nav,
  ...auth,
  ...home,
  ...people,
  ...records,
  ...tree,
  ...forms,
  ...settings,
  ...errors,
  ...chi,
}

/**
 * The rare English word that needs two different Vietnamese ones, reached
 * with `tc(context, source)`.
 */
export const viByContext: Record<string, Record<string, string>> = {}
