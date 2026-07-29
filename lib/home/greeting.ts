/**
 * Vietnamese time-of-day greeting + given-name helpers for the Living Home.
 */

export type VietnameseDaypart = 'sáng' | 'trưa' | 'chiều' | 'tối'

/**
 * Time-of-day word for "Chào buổi {x}".
 * 5–11 sáng · 11–13 trưa · 13–18 chiều · otherwise tối.
 */
export function vietnameseDaypart(date: Date = new Date()): VietnameseDaypart {
  const h = date.getHours()
  if (h >= 5 && h < 11) return 'sáng'
  if (h >= 11 && h < 13) return 'trưa'
  if (h >= 13 && h < 18) return 'chiều'
  return 'tối'
}

/**
 * Vietnamese given name = the LAST whitespace token of a full name
 * (family name comes first: "Nguyễn Ngọc Tú" → "Tú").
 * Falls back to the input itself for single-token names/usernames.
 */
export function givenName(fullNameOrUsername: string): string {
  const tokens = fullNameOrUsername.trim().split(/\s+/)
  return tokens[tokens.length - 1] || fullNameOrUsername
}
