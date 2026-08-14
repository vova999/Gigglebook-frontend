/**
 * Adding a relative from the tree — deciding *which families to touch*.
 *
 * Gramps has no "sibling" or "parent" edge. Everything is a Family row with a
 * father, a mother and a child list, so every kinship a person recognises has
 * to be translated into an operation on one of those rows:
 *
 *   son / daughter  → a child in a family the anchor is a PARENT of
 *   child           → the same, when the chart doesn't know the gender yet
 *   brother/sister  → another child in the family the anchor is a CHILD of
 *   father / mother → the empty parent slot of that same family
 *   partner         → a brand-new family joining the anchor and the newcomer
 *
 * The translation is the part that is easy to get subtly wrong (adding a
 * sibling to the wrong family silently re-parents somebody), so it lives here
 * as a pure function over plain data and is unit-tested. Nothing in this file
 * talks to the network; `lib/api/tree-edit.ts` executes what it returns.
 */

import { getLocale, pick, type Locale } from '@/lib/i18n/locale'
import { FEMALE, MALE, UNKNOWN, type GenderCode } from '@/lib/people/gender'

export type RelativeKind =
  | 'father'
  | 'mother'
  | 'brother'
  | 'sister'
  | 'son'
  | 'daughter'
  | 'partner'
  | 'child'

/**
 * The kinds a one-tap ghost ring offers. 'child' stays out: it exists for
 * chart slots (a descendant chart's "+ Add child") where the new person's
 * gender is asked in the form rather than implied by the kind — the ring
 * already offers the gendered pair instead.
 */
export type OfferedKind = Exclude<RelativeKind, 'child'>

export interface FamilyLink {
  handle: string
  father: string | null
  mother: string | null
  children: string[]
}

export interface Anchor {
  handle: string
  gender?: number
  /** The family the anchor is a CHILD of (their parents), if recorded. */
  parentFamily: FamilyLink | null
  /** Families the anchor is a PARENT in — one per partner, plus any solo one. */
  families: FamilyLink[]
}

/** A handle we already hold, or the person this plan is about to create. */
export type Ref = { kind: 'new' } | { kind: 'handle'; handle: string }

export const NEW: Ref = { kind: 'new' }
export const at = (handle: string): Ref => ({ kind: 'handle', handle })

export type Step =
  | { op: 'create-family'; father: Ref | null; mother: Ref | null; children: Ref[] }
  | { op: 'add-child'; family: string; child: Ref }
  | { op: 'set-parent'; family: string; role: 'father' | 'mother'; person: Ref }

export interface AddPlan {
  kind: RelativeKind
  /** Gender the new person is created with. */
  gender: GenderCode
  /** Run in order, substituting the created person wherever a `new` ref appears. */
  steps: Step[]
}

export interface PlanOptions {
  /** Which of the anchor's families a child joins. Required when several exist. */
  familyHandle?: string
  /** Gender for the kinds that don't imply one — a partner or an open child slot. */
  gender?: GenderCode
}

/**
 * Gramps writes an absent parent as `""`, not null, and the chart's normaliser
 * passes that straight through. Treat both as "nobody there".
 */
const filled = (handle: string | null | undefined): handle is string =>
  typeof handle === 'string' && handle.trim() !== ''

/** The parent slot a person of this gender occupies in a Family row. */
function slotFor(gender: number | undefined): 'father' | 'mother' {
  return gender === FEMALE ? 'mother' : 'father'
}

/**
 * Seat a couple in the two parent slots.
 *
 * A Family has exactly one father slot and one mother slot, so a same-sex or
 * unknown-gender couple still has to be seated somewhere. Gender decides when
 * it can; when both want the same slot the anchor keeps the one their gender
 * implies and the newcomer takes the other, which keeps the arrangement
 * stable and reversible rather than refusing to record the relationship.
 */
function seatCouple(
  anchorGender: number | undefined,
  partnerGender: number | undefined
): { anchor: 'father' | 'mother'; partner: 'father' | 'mother' } {
  const anchorSlot = slotFor(anchorGender)
  const partnerSlot = slotFor(partnerGender)
  if (anchorSlot !== partnerSlot) return { anchor: anchorSlot, partner: partnerSlot }
  return {
    anchor: anchorSlot,
    partner: anchorSlot === 'father' ? 'mother' : 'father',
  }
}

const GENDER_OF: Record<Exclude<RelativeKind, 'partner' | 'child'>, GenderCode> = {
  father: MALE,
  mother: FEMALE,
  brother: MALE,
  sister: FEMALE,
  son: MALE,
  daughter: FEMALE,
}

/**
 * Which relatives it makes sense to offer for this person.
 *
 * A second father is not offered when one is already recorded — that is a
 * correction (or an adoptive family), which belongs in a considered edit, not
 * a one-tap add. Everything else is always available: a childless person can
 * gain a child, and a person with no recorded parents can still gain a
 * sibling (they get a parentless family holding just the two of them, which
 * is exactly how Gramps records siblings of unknown parents).
 */
export function offeredRelatives(anchor: Anchor): OfferedKind[] {
  const offered: OfferedKind[] = []
  if (!filled(anchor.parentFamily?.father)) offered.push('father')
  if (!filled(anchor.parentFamily?.mother)) offered.push('mother')
  offered.push('brother', 'sister', 'partner', 'son', 'daughter')
  return offered
}

/**
 * The families a new child could join — one entry per partner, plus any
 * family the anchor already parents alone. More than one means the form has
 * to ask "with which partner?" before a plan can be made.
 */
export function childFamilies(anchor: Anchor): FamilyLink[] {
  return anchor.families
}

export class AmbiguousFamilyError extends Error {
  readonly families: FamilyLink[]
  constructor(families: FamilyLink[]) {
    super('Which family should the child join?')
    this.name = 'AmbiguousFamilyError'
    this.families = families
  }
}

export function planAddRelative(
  anchor: Anchor,
  kind: RelativeKind,
  options: PlanOptions = {}
): AddPlan {
  const gender: GenderCode =
    kind === 'partner'
      ? (options.gender ?? oppositeOf(anchor.gender))
      : kind === 'child'
        ? (options.gender ?? UNKNOWN)
        : GENDER_OF[kind]

  const plan = (steps: Step[]): AddPlan => ({ kind, gender, steps })

  switch (kind) {
    case 'father':
    case 'mother': {
      const role = kind
      const family = anchor.parentFamily
      // Slot free in a family that already exists → fill it, so the anchor's
      // existing siblings gain the parent too. Only invent a family when the
      // anchor has no recorded parents at all.
      if (family && !filled(role === 'father' ? family.father : family.mother)) {
        return plan([{ op: 'set-parent', family: family.handle, role, person: NEW }])
      }
      return plan([
        {
          op: 'create-family',
          father: role === 'father' ? NEW : null,
          mother: role === 'mother' ? NEW : null,
          children: [at(anchor.handle)],
        },
      ])
    }

    case 'brother':
    case 'sister': {
      const family = anchor.parentFamily
      if (family) return plan([{ op: 'add-child', family: family.handle, child: NEW }])
      // No recorded parents: a family with two children and no parents is a
      // legitimate Gramps record, and it keeps the siblings linked so that
      // naming their parents later attaches them to both at once.
      return plan([
        { op: 'create-family', father: null, mother: null, children: [at(anchor.handle), NEW] },
      ])
    }

    case 'son':
    case 'daughter':
    case 'child': {
      const families = childFamilies(anchor)
      const chosen = options.familyHandle
        ? families.find((f) => f.handle === options.familyHandle)
        : families.length === 1
          ? families[0]
          : undefined
      if (chosen) return plan([{ op: 'add-child', family: chosen.handle, child: NEW }])
      if (families.length > 1) throw new AmbiguousFamilyError(families)
      // Childless and partnerless: the anchor becomes a lone parent. Naming
      // the other parent later fills the empty slot in this same family.
      const slot = slotFor(anchor.gender)
      return plan([
        {
          op: 'create-family',
          father: slot === 'father' ? at(anchor.handle) : null,
          mother: slot === 'mother' ? at(anchor.handle) : null,
          children: [NEW],
        },
      ])
    }

    case 'partner': {
      const seats = seatCouple(anchor.gender, gender)
      // An EMPTY family the anchor already parents alone — no partner, no
      // children — is a placeholder nobody meant to keep, so seat the partner
      // there instead of leaving it behind. A solo family WITH children is
      // left alone on purpose: the missing parent there may or may not be
      // this person, and quietly deciding that it is would re-parent
      // somebody's children on a single tap. Naming a child's mother or
      // father from that child's own card is the deliberate way to say so.
      const vacant = anchor.families.find(
        (f) =>
          f.children.length === 0 &&
          !filled(f[seats.partner]) &&
          filled(f[seats.anchor]) &&
          f[seats.anchor] === anchor.handle
      )
      if (vacant) {
        return plan([
          { op: 'set-parent', family: vacant.handle, role: seats.partner, person: NEW },
        ])
      }
      return plan([
        {
          op: 'create-family',
          father: seats.anchor === 'father' ? at(anchor.handle) : NEW,
          mother: seats.anchor === 'mother' ? at(anchor.handle) : NEW,
          children: [],
        },
      ])
    }
  }
}

/**
 * Read an anchor out of a chart node.
 *
 * Deliberately uses the RAW refs rather than the chart's resolved ones: the
 * chart resolves a handle to null when that person wasn't fetched, and a
 * mother who is merely off-screen must not read as a free mother slot.
 */
export function anchorFromPerson(person: {
  handle: string
  gender?: number
  extended?: {
    primary_parent_family?: Record<string, unknown> | null
    families?: Array<Record<string, unknown>>
  }
}): Anchor {
  const refOf = (child: unknown): string =>
    typeof child === 'string' ? child : String((child as { ref?: string })?.ref ?? '')
  const asLink = (family: Record<string, unknown>): FamilyLink => ({
    handle: String(family.handle ?? ''),
    father: (family.father ?? family.father_handle ?? null) as string | null,
    mother: (family.mother ?? family.mother_handle ?? null) as string | null,
    children: ((family.children ?? family.child_ref_list ?? []) as unknown[])
      .map(refOf)
      .filter(Boolean),
  })

  const parent = person.extended?.primary_parent_family
  return {
    handle: person.handle,
    gender: person.gender,
    parentFamily: parent && parent.handle ? asLink(parent) : null,
    families: (person.extended?.families ?? []).map(asLink).filter((f) => f.handle),
  }
}

/** A partner's default gender: the other one, when we know the anchor's. */
export function oppositeOf(gender: number | undefined): GenderCode {
  if (gender === MALE) return FEMALE
  if (gender === FEMALE) return MALE
  return UNKNOWN
}

/* ---- Copy ---------------------------------------------------------------
 *
 * One language at a time (see lib/i18n/locale). These used to be two tables
 * rendered one above the other — "Add son" with "con trai" underneath — on a
 * card 132px wide. Stacking a translation under its own source is not a
 * bilingual UI; it is the same sentence twice, and it cost the card the line
 * it needed for anything else.
 *
 * The Vietnamese kin words carry a distinction English lacks (anh = elder
 * brother, em trai = younger), which is why they were tempting to keep
 * everywhere. They belong in the `vi` column, shown when the app is speaking
 * Vietnamese — not bolted onto the English one.
 */

/** The action, as a button/card reads it: "Add son". */
const LABELS: Record<Locale, Record<RelativeKind, string>> = {
  en: {
    father: 'Add father',
    mother: 'Add mother',
    brother: 'Add brother',
    sister: 'Add sister',
    partner: 'Add partner',
    son: 'Add son',
    daughter: 'Add daughter',
    child: 'Add child',
  },
  vi: {
    father: 'Thêm bố',
    mother: 'Thêm mẹ',
    brother: 'Thêm anh / em trai',
    sister: 'Thêm chị / em gái',
    partner: 'Thêm vợ / chồng',
    son: 'Thêm con trai',
    daughter: 'Thêm con gái',
    child: 'Thêm con',
  },
}

/** The relationship as a noun, for prose: "the son of Ngọc Tú Nguyễn". */
const KIN: Record<Locale, Record<RelativeKind, string>> = {
  en: {
    father: 'father',
    mother: 'mother',
    brother: 'brother',
    sister: 'sister',
    partner: 'partner',
    son: 'son',
    daughter: 'daughter',
    child: 'child',
  },
  vi: {
    father: 'bố / cha',
    mother: 'mẹ',
    brother: 'anh / em trai',
    sister: 'chị / em gái',
    partner: 'vợ, chồng, bạn đời…',
    son: 'con trai',
    daughter: 'con gái',
    child: 'con',
  },
}

export function relativeLabel(kind: RelativeKind, locale: Locale = getLocale()): string {
  return pick(LABELS, locale)[kind]
}

export function relativeKin(kind: RelativeKind, locale: Locale = getLocale()): string {
  return pick(KIN, locale)[kind]
}
