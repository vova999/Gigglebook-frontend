/**
 * One palette for every tree chart — family, ancestors, descendants, fan.
 *
 * A card's border says **who this is**: the gender colour, kept light so a
 * wall of cards stays calm. The ring around the root says **where the tree
 * is drawn from** — so it is a deeper, more saturated shade of that same
 * hue. Same hue, because the root is not a different kind of person; deeper,
 * because a ring in the border's own colour would read as a doubled border
 * and the root would stop standing out. (It used to be one lacquer red for
 * everyone, which said nothing about who was at the centre.)
 *
 * Gramps gender codes: 0 = female, 1 = male, anything else unknown.
 */

export const GENDER_COLOR = (g?: number) =>
  g === 1 ? '#17B4CE' : g === 0 ? '#FC8181' : '#CCCCCC'

export const ROOT_RING = (g?: number) =>
  g === 1 ? '#0B6E85' : g === 0 ? '#C43A5B' : '#6B6257'

export const CONNECTOR = '#999999'
