/**
 * Building the body for a Gramps `PUT /api/<type>/{handle}`.
 *
 * The endpoint REPLACES the object; it does not merge. The server rebuilds
 * the object from the body alone, so a partial body fails twice over: with no
 * `handle` it cannot identify what it is writing (`has_handle()` fails and
 * `update_object` raises, surfacing as 400 "Error while updating object"), and
 * once given a handle it would silently drop every field the body omitted —
 * references, notes, media, citations, tags.
 *
 * Verified against a live gramps-web-api: the partial bodies the edit forms
 * used to send return 400 on `/api/places/`, `/api/events/`, `/api/notes/`
 * and `/api/families/` alike. The reference client has always done
 * read-modify-write over the whole fetched object
 * (gramps-web/src/views/GrampsjsViewObject.js), and so must we.
 */

/** Fields the API computes and hands back but refuses on the way in. */
interface ServerComputed {
  extended?: unknown
  profile?: unknown
  backlinks?: unknown
  formatted?: unknown
}

/**
 * The whole fetched object with `edits` merged in, ready to PUT.
 *
 * `className` is the Gramps `_class` ("Place", "Event", …). The list
 * endpoints omit it, and the server wants it, so it is set here rather than
 * trusted from the response.
 */
export function grampsUpdatePayload<T extends { handle?: string }>(
  object: T,
  className: string,
  edits: Partial<T>
): Partial<T> {
  const { extended, profile, backlinks, formatted, ...stored } = object as T & ServerComputed
  return {
    ...(stored as Partial<T>),
    _class: className,
    handle: object.handle,
    ...edits,
  } as Partial<T>
}

/**
 * The handle of the object just created by `POST /api/<type>/`.
 *
 * A create does not answer with the new object. It answers with the
 * TRANSACTION it committed — an array of one entry per changed object,
 * `[{_class, handle, old, new}]` — so reading `.handle` off the response
 * gives undefined, and every "create" page redirected to `/<type>/undefined`.
 * The single object form is still accepted in case a deployment answers that
 * way.
 */
export function createdHandle(data: unknown): string | undefined {
  const entry = Array.isArray(data) ? data[0] : data
  if (!entry || typeof entry !== 'object') return undefined
  const record = entry as { handle?: unknown; new?: { handle?: unknown } }
  if (typeof record.handle === 'string') return record.handle
  if (typeof record.new?.handle === 'string') return record.new.handle
  return undefined
}
