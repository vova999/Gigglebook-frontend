import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_LOCALE, getLocale, setLocale } from '@/lib/i18n/locale'
import { t, tc } from '@/lib/i18n/translate'
import { vi as viDictionary } from '@/lib/i18n/vi'

afterEach(() => setLocale(DEFAULT_LOCALE, { persist: false }))

describe('t()', () => {
  it('is the identity in English — the source string IS the English copy', () => {
    expect(t('Add a memory')).toBe('Add a memory')
    expect(t('nothing has ever been translated to this')).toBe(
      'nothing has ever been translated to this'
    )
  })

  it('answers in Vietnamese once the locale moves', () => {
    setLocale('vi', { persist: false })
    expect(getLocale()).toBe('vi')
    expect(t('Add a memory')).toBe('Thêm một kỷ niệm')
  })

  it('falls back to the English source rather than showing a key', () => {
    setLocale('vi', { persist: false })
    // A string a family typed themselves, or one nobody has translated yet.
    expect(t('Bà nội Mai')).toBe('Bà nội Mai')
  })

  it('fills named placeholders, and leaves unknown ones alone', () => {
    expect(t('Reply to {name}', { name: 'Tú' })).toBe('Reply to Tú')
    expect(t('Reply to {name}')).toBe('Reply to {name}')
    setLocale('vi', { persist: false })
    expect(t('Reply to {name}', { name: 'Tú' })).toBe('Trả lời Tú')
  })

  it('takes an explicit locale, for code that threads one through', () => {
    expect(t('Add a memory', undefined, 'vi')).toBe('Thêm một kỷ niệm')
    expect(t('Add a memory', undefined, 'en')).toBe('Add a memory')
  })

  it('tc() falls back to the plain translation when a context has no entry', () => {
    setLocale('vi', { persist: false })
    expect(tc('nowhere', 'Add a memory')).toBe('Thêm một kỷ niệm')
  })
})

describe('the Vietnamese dictionary', () => {
  it('carries every placeholder its English source does', () => {
    // "{name} nói:" losing its {name} would print a sentence with a hole in
    // it — and only in Vietnamese, where nobody reviewing English would see.
    const holes = (text: string) => (text.match(/\{(\w+)\}/g) ?? []).sort()
    const mismatched = Object.entries(viDictionary)
      .filter(([source, translated]) => {
        const from = holes(source)
        const to = holes(translated)
        return from.join(',') !== to.join(',')
      })
      .map(([source]) => source)

    expect(mismatched).toEqual([])
  })

  it('never answers with an empty string', () => {
    const blank = Object.entries(viDictionary)
      .filter(([, translated]) => !translated.trim())
      .map(([source]) => source)
    expect(blank).toEqual([])
  })

  it('keeps the edge whitespace of fragments that sit against other text', () => {
    // Keys like "On " and " in {family}" are glued to a name or an element
    // beside them; dropping the space runs the two words together.
    const edgeSpaced = Object.entries(viDictionary).filter(
      ([source]) => source !== source.trim()
    )
    for (const [source, translated] of edgeSpaced) {
      expect(/^\s/.test(source)).toBe(/^\s/.test(translated))
      expect(/\s$/.test(source)).toBe(/\s$/.test(translated))
    }
  })
})
