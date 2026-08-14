/**
 * Writing new people (and their links) back into Gramps.
 *
 * Two things about this API shape the code below:
 *
 *  1. POST/PUT return a TRANSACTION, not the object — a list of
 *     `{_class, type, handle, old, new}` records covering every row the write
 *     touched. The new person's handle has to be read out of it.
 *  2. The API maintains BOTH sides of a family link itself: posting a Family
 *     with a father and children also rewrites those people's `family_list`
 *     and `parent_family_list` (verified against the running server — a POST
 *     reported two Person updates alongside the Family add). So we never
 *     write `family_list` by hand, which is exactly the sort of bookkeeping
 *     that leaves a tree half-linked.
 *
 * PUT REPLACES the object, so every family edit here is a read-modify-write
 * against the row as the server currently holds it.
 */

import { apiClient } from './client'
import { unwrap, type TransactionRecord } from './transactions'
import { createDetailedPerson, type DetailedPersonInput } from './person-create'
import type { AddPlan, Ref, Step } from '@/lib/tree/add-relative'

export type { CreatedPerson } from './person-create'

/** Everything the add form may know about the person; gender comes from the plan. */
export type NewRelativeInput = Omit<DetailedPersonInput, 'gender'>

async function getFamily(handle: string): Promise<Record<string, unknown>> {
  return unwrap(
    await apiClient.get<Record<string, unknown>>(`/api/families/${handle}`),
    'read the family'
  )
}

async function putFamily(handle: string, family: Record<string, unknown>): Promise<void> {
  unwrap(
    await apiClient.put<TransactionRecord[]>(`/api/families/${handle}`, family),
    'update the family'
  )
}

/**
 * Run a plan from `lib/tree/add-relative.ts`: create the person — together
 * with any birth/death events, new places and note, in one transaction via
 * `createDetailedPerson` — then perform each linking step with the created
 * handle substituted in.
 *
 * The person is created first and deliberately survives a later failure — a
 * half-finished add leaves a real person in the tree who can be linked by
 * hand, which is recoverable; rolling them back would delete a record the
 * family may have just typed. (The linking steps themselves can't join the
 * creation transaction: adding to an EXISTING family is a PUT.)
 */
export async function applyAddPlan(plan: AddPlan, person: NewRelativeInput) {
  const created = await createDetailedPerson({ ...person, gender: plan.gender })
  const resolve = (ref: Ref | null): string | null =>
    ref === null ? null : ref.kind === 'new' ? created.handle : ref.handle

  for (const step of plan.steps) {
    await runStep(step, resolve)
  }
  return created
}

async function runStep(step: Step, resolve: (ref: Ref | null) => string | null): Promise<void> {
  switch (step.op) {
    case 'create-family': {
      const payload: Record<string, unknown> = { _class: 'Family' }
      const father = resolve(step.father)
      const mother = resolve(step.mother)
      if (father) payload.father_handle = father
      if (mother) payload.mother_handle = mother
      payload.child_ref_list = step.children
        .map((child) => resolve(child))
        .filter((handle): handle is string => !!handle)
        .map((handle) => ({ _class: 'ChildRef', ref: handle }))
      unwrap(
        await apiClient.post<TransactionRecord[]>('/api/families/', payload),
        'create the family'
      )
      return
    }

    case 'add-child': {
      const child = resolve(step.child)
      if (!child) return
      const family = await getFamily(step.family)
      const children = Array.isArray(family.child_ref_list) ? family.child_ref_list : []
      // Idempotent: re-running a plan must not list the same child twice.
      const already = children.some(
        (ref: unknown) => (ref as { ref?: string } | null)?.ref === child
      )
      if (already) return
      family.child_ref_list = [...children, { _class: 'ChildRef', ref: child }]
      await putFamily(step.family, family)
      return
    }

    case 'set-parent': {
      const parent = resolve(step.person)
      if (!parent) return
      const family = await getFamily(step.family)
      family[`${step.role}_handle`] = parent
      await putFamily(step.family, family)
      return
    }
  }
}
