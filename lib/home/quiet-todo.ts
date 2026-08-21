/**
 * "Quiet to-do" derivation — gentle questions about gaps in the record,
 * scanned client-side from the cached people list.
 */

import type { Person } from '@/types/models'
import { getPersonName } from '@/lib/api/people'
import { isUnnamed } from '@/lib/people/person-name'

export interface QuietTodo {
  question: string
  subNote: string
  hint: string
  personHandle?: string
}

function hasDate(eventLike: unknown): boolean {
  if (!eventLike || typeof eventLike !== 'object') return false
  const date = (eventLike as Record<string, unknown>).date
  if (typeof date === 'string') return date.trim().length > 0
  return date != null
}

function hasPlace(eventLike: unknown): boolean {
  if (!eventLike || typeof eventLike !== 'object') return false
  const place = (eventLike as Record<string, unknown>).place
  if (typeof place === 'string') return place.trim().length > 0
  return place != null
}

/**
 * Up to `max` open questions, deceased relatives first (their record is
 * hardest to recover later).
 */
export function deriveQuietTodos(people: Person[], max: number = 3): QuietTodo[] {
  const missingBirthDeceased: QuietTodo[] = []
  const missingBirthLiving: QuietTodo[] = []
  const missingDeathPlace: QuietTodo[] = []

  for (const person of people) {
    const name = getPersonName(person)
    if (isUnnamed(name)) continue

    const birth = person.profile?.birth
    const death = person.profile?.death
    const deceased = hasDate(death)

    if (!hasDate(birth)) {
      const todo: QuietTodo = {
        question: `When was ${name} born?`,
        subNote: 'No birth date in the record yet.',
        hint: 'open · ask the elders',
        personHandle: person.handle,
      }
      if (deceased) missingBirthDeceased.push(todo)
      else missingBirthLiving.push(todo)
      continue
    }

    if (deceased && !hasPlace(death)) {
      missingDeathPlace.push({
        question: `Where did ${name} pass away?`,
        subNote: 'The date is recorded, the place is not.',
        hint: 'open · place missing',
        personHandle: person.handle,
      })
    } else if (!hasPlace(birth)) {
      missingDeathPlace.push({
        question: `Where was ${name} born?`,
        subNote: 'A village or city would complete it.',
        hint: 'open · place missing',
        personHandle: person.handle,
      })
    }
  }

  return [...missingBirthDeceased, ...missingDeathPlace, ...missingBirthLiving].slice(0, max)
}
