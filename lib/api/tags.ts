/**
 * Tags — the little labels shared across every record type.
 *
 * A person references tags by handle in `tag_list`; the Tag rows themselves
 * live under `/api/tags/`. Names are matched case-insensitively on reuse so
 * "chiến tranh" and "Chiến tranh" stay one tag.
 */

import { apiClient } from './client'
import { createdIn, unwrap, type TransactionRecord } from './transactions'
import type { Tag } from '@/types/models'

export async function getTags(): Promise<Tag[]> {
  return unwrap(await apiClient.get<Tag[]>('/api/tags/'), 'read the tags')
}

export async function createTag(name: string): Promise<Tag> {
  const trimmed = name.trim()
  const txn = unwrap(
    await apiClient.post<TransactionRecord[]>('/api/tags/', { _class: 'Tag', name: trimmed }),
    'create the tag'
  )
  const record = createdIn(txn, 'Tag')
  return { ...(record.new as Partial<Tag>), _class: 'Tag', handle: record.handle, name: trimmed }
}

export async function findOrCreateTag(name: string): Promise<Tag> {
  const wanted = name.trim().toLocaleLowerCase()
  const existing = (await getTags()).find((tag) => tag.name?.toLocaleLowerCase() === wanted)
  return existing ?? createTag(name)
}
