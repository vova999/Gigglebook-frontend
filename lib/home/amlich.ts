/**
 * Âm lịch — Vietnamese lunisolar calendar conversion.
 *
 * Implements Hồ Ngọc Đức's astronomical algorithm (new-moon instants +
 * apparent sun longitude, per Meeus), the de-facto reference for the
 * Vietnamese calendar. Month boundaries are computed for the Vietnam
 * meridian — the traditional calendar is defined there, and a family in
 * San Jose still observes giỗ on the Vietnam lunar date.
 *
 * That meridian moved: the calendar followed UTC+8 until decree 121/CP
 * put official time at UTC+7 from 1 Jan 1968 (hence Tết Mậu Thân falling
 * a day apart in the North and South). Each astronomical instant is
 * evaluated under the convention in force at that instant, so a lunar
 * year spanning the boundary gets each month right. Passing an explicit
 * `timeZone` bypasses the rule and computes at a flat offset.
 *
 * Valid over the whole genealogical range (~1800–2199).
 */

/** VN official time since 1 Jan 1968 (decree 121/CP, 8 Aug 1967). */
export const VN_TZ = 7
/** The convention the Vietnamese calendar followed before 1968. */
export const VN_TZ_PRE_1968 = 8

export interface LunarDate {
  day: number
  month: number
  year: number
  /** True when the date falls in a leap (nhuận) month. */
  leap: boolean
}

const INT = Math.floor
const DR = Math.PI / 180

/** Julian day number from a (proleptic) Gregorian/Julian calendar date. */
export function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = INT((14 - mm) / 12)
  const y = yy + 4800 - a
  const m = mm + 12 * a - 3
  let jd =
    dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045
  if (jd < 2299161) {
    jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083
  }
  return jd
}

/** Inverse of jdFromDate. Returns [day, month, year]. */
export function jdToDate(jd: number): [number, number, number] {
  let a: number, b: number, c: number
  if (jd > 2299160) {
    a = jd + 32044
    b = INT((4 * a + 3) / 146097)
    c = a - INT((b * 146097) / 4)
  } else {
    b = 0
    c = jd + 32082
  }
  const d = INT((4 * c + 3) / 1461)
  const e = c - INT((1461 * d) / 4)
  const m = INT((5 * e + 2) / 153)
  const day = e - INT((153 * m + 2) / 5) + 1
  const month = m + 3 - 12 * INT(m / 10)
  const year = b * 100 + d - 4800 + INT(m / 10)
  return [day, month, year]
}

/** Local midnight of 1 Jan 1968 (+7), as a UT Julian-date instant. */
const TZ_CUTOFF_JD = jdFromDate(1, 1, 1968) - 0.5 - VN_TZ / 24

/** Convention in force at a JD instant; an explicit tz overrides (tests). */
function tzAt(jd: number, timeZone?: number): number {
  return timeZone !== undefined ? timeZone : jd < TZ_CUTOFF_JD ? VN_TZ_PRE_1968 : VN_TZ
}

/** Julian date (with fraction) of the k-th new moon since 1900 Jan 0.5. */
function newMoon(k: number): number {
  const T = k / 1236.85
  const T2 = T * T
  const T3 = T2 * T
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * DR)
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * DR) + 0.0021 * Math.sin(2 * DR * M)
  C1 = C1 - 0.4068 * Math.sin(Mpr * DR) + 0.0161 * Math.sin(DR * 2 * Mpr)
  C1 = C1 - 0.0004 * Math.sin(DR * 3 * Mpr)
  C1 = C1 + 0.0104 * Math.sin(DR * 2 * F) - 0.0051 * Math.sin(DR * (M + Mpr))
  C1 = C1 - 0.0074 * Math.sin(DR * (M - Mpr)) + 0.0004 * Math.sin(DR * (2 * F + M))
  C1 = C1 - 0.0004 * Math.sin(DR * (2 * F - M)) - 0.0006 * Math.sin(DR * (2 * F + Mpr))
  C1 = C1 + 0.001 * Math.sin(DR * (2 * F - Mpr)) + 0.0005 * Math.sin(DR * (2 * Mpr + M))
  let deltat: number
  if (T < -11) {
    deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
  } else {
    deltat = -0.000278 + 0.000265 * T + 0.000262 * T2
  }
  return Jd1 + C1 - deltat
}

/** Apparent sun longitude in radians at Julian date jdn. */
function sunLongitude(jdn: number): number {
  const T = (jdn - 2451545.0) / 36525
  const T2 = T * T
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(DR * M)
  DL += (0.019993 - 0.000101 * T) * Math.sin(DR * 2 * M) + 0.00029 * Math.sin(DR * 3 * M)
  let L = (L0 + DL) * DR
  L -= Math.PI * 2 * INT(L / (Math.PI * 2))
  return L
}

/** Sun longitude as a major-term index 0..11 at local midnight of `dayNumber`. */
function getSunLongitude(dayNumber: number, timeZone?: number): number {
  // Resolve the convention from the integer day number itself: a local day
  // before 1968-01-01 had its midnight defined at +8.
  const tz = tzAt(dayNumber, timeZone)
  return INT((sunLongitude(dayNumber - 0.5 - tz / 24) / Math.PI) * 6)
}

/** Local day number on which the k-th new moon falls. */
function getNewMoonDay(k: number, timeZone?: number): number {
  const jd = newMoon(k)
  return INT(jd + 0.5 + tzAt(jd, timeZone) / 24)
}

/** Day number of the start of lunar month 11 (the month holding the winter solstice). */
function getLunarMonth11(yy: number, timeZone?: number): number {
  const off = jdFromDate(31, 12, yy) - 2415021
  const k = INT(off / 29.530588853)
  let nm = getNewMoonDay(k, timeZone)
  if (getSunLongitude(nm, timeZone) >= 9) {
    nm = getNewMoonDay(k - 1, timeZone)
  }
  return nm
}

/** Offset (in months from month 11) of the leap month, for a 13-month year. */
function getLeapMonthOffset(a11: number, timeZone?: number): number {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5)
  let last = 0
  let i = 1
  let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone)
  do {
    last = arc
    i++
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone)
  } while (arc !== last && i < 14)
  return i - 1
}

/**
 * Gregorian → lunar. With no explicit `timeZone`, applies the historical
 * Vietnamese convention (+8 before 1968, +7 after).
 */
export function solarToLunar(
  dd: number,
  mm: number,
  yy: number,
  timeZone?: number
): LunarDate {
  const dayNumber = jdFromDate(dd, mm, yy)
  const k = INT((dayNumber - 2415021.076998695) / 29.530588853)
  let monthStart = getNewMoonDay(k + 1, timeZone)
  if (monthStart > dayNumber) {
    monthStart = getNewMoonDay(k, timeZone)
  }
  let a11 = getLunarMonth11(yy, timeZone)
  let b11 = a11
  let lunarYear: number
  if (a11 >= monthStart) {
    lunarYear = yy
    a11 = getLunarMonth11(yy - 1, timeZone)
  } else {
    lunarYear = yy + 1
    b11 = getLunarMonth11(yy + 1, timeZone)
  }
  const lunarDay = dayNumber - monthStart + 1
  const diff = INT((monthStart - a11) / 29)
  let leap = false
  let lunarMonth = diff + 11
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timeZone)
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10
      if (diff === leapMonthDiff) {
        leap = true
      }
    }
  }
  if (lunarMonth > 12) {
    lunarMonth -= 12
  }
  if (lunarMonth >= 11 && diff < 4) {
    lunarYear -= 1
  }
  return { day: lunarDay, month: lunarMonth, year: lunarYear, leap }
}

/**
 * Lunar → Gregorian. Returns null for an impossible date (e.g. asking for a
 * leap month in a year that doesn't have that leap month).
 */
export function lunarToSolar(
  lunarDay: number,
  lunarMonth: number,
  lunarYear: number,
  lunarLeap = false,
  timeZone?: number
): [number, number, number] | null {
  let a11: number, b11: number
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, timeZone)
    b11 = getLunarMonth11(lunarYear, timeZone)
  } else {
    a11 = getLunarMonth11(lunarYear, timeZone)
    b11 = getLunarMonth11(lunarYear + 1, timeZone)
  }
  const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853)
  let off = lunarMonth - 11
  if (off < 0) {
    off += 12
  }
  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, timeZone)
    let leapMonth = leapOff - 2
    if (leapMonth < 0) {
      leapMonth += 12
    }
    if (lunarLeap && lunarMonth !== leapMonth) {
      return null
    } else if (lunarLeap || off >= leapOff) {
      off += 1
    }
  }
  const monthStart = getNewMoonDay(k + off, timeZone)
  return jdToDate(monthStart + lunarDay - 1)
}

/** Number of days (29 or 30) in the given lunar month. */
export function lunarMonthLength(
  lunarMonth: number,
  lunarYear: number,
  lunarLeap = false,
  timeZone?: number
): number {
  const first = lunarToSolar(1, lunarMonth, lunarYear, lunarLeap, timeZone)
  if (!first) return 30
  const startJd = jdFromDate(...first)
  // Day 30 exists iff the next new moon is 30 days out; probe via day 29 + 2.
  const nextMonthStartLunar = solarToLunar(...jdToDate(startJd + 29), timeZone)
  return nextMonthStartLunar.day === 30 ? 30 : 29
}
