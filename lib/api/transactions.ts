/**
 * The Gramps Web API answers writes with a TRANSACTION, not the object — a
 * list of `{_class, type, handle, old, new}` records covering every row the
 * write touched. Anything that creates a row has to dig the new handle out
 * of that list; these helpers are that digging, shared by every write path
 * (people, families, events, places, notes, media, tags).
 */

export interface TransactionRecord {
  _class?: string
  type: 'add' | 'update' | 'delete'
  handle: string
  old?: Record<string, unknown> | null
  new?: Record<string, unknown> | null
}

export function unwrap<T>(response: { data?: T } | { error?: string }, what: string): T {
  if ('data' in response && response.data !== undefined) return response.data
  throw new Error(('error' in response && response.error) || `Failed to ${what}`)
}

/**
 * The record for the row of `objectClass` this transaction created. Some
 * server versions stamp the class on the record itself, others only on the
 * embedded object — both shapes are accepted.
 */
export function createdIn(txn: TransactionRecord[], objectClass: string): TransactionRecord {
  const record = Array.isArray(txn)
    ? txn.find(
        (item) =>
          item?.type === 'add' &&
          (item._class === objectClass ||
            (item.new as { _class?: string } | null)?._class === objectClass)
      )
    : undefined
  if (!record?.handle) {
    throw new Error(`The server did not report a new ${objectClass.toLowerCase()}`)
  }
  return record
}
