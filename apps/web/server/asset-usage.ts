import type { SupabaseClient } from '@supabase/supabase-js'
import { docSchema, type ProjectDoc } from '@inflozo/section-runtime'
import { IDS_AT_ONCE, imagesNamed, inFolder, sectionsNaming } from '../lib/assets.ts'
import type { PlanId, Room } from '../lib/plan.ts'
import { placeholderFor } from '../lib/style-pack.ts'
import { writeUsages } from './asset-io.ts'
import { readRoom } from './asset-upload.ts'

/**
 * STORY 8.4 — WHERE AN IMAGE IS USED, AND ITS DELETE.
 *
 * THE INDEX, `asset_usages`: one row per image and project, written by the server alone (AD-8) after every write of a project's docs —
 * the editor's save, the Routes Manager's and Theme settings' writers (`server-wiring.test.ts` makes a missed one red) — each in Next's
 * `after()`, so a save is never slower and never fails because of it. It reads the project's STORED docs on the caller's own session,
 * parsed through the doc schema (AD-27), and names every image id anywhere in any section's content (`imagesNamed`): it counts on the
 * safe side, because counting too many only warns too much and counting too few loses an image. Never read when a page is drawn (FR-K4).
 *
 * THE DELETE never trusts the index alone: the window adds every project whose copy in this browser names the image
 * (`lib/local-store.ts`) before it offers Delete image. Then here: the row read on the caller's own session, so only the caller's own
 * image is touched; the files its row names, each inside the caller's own folder (`inFolder`), removed first; then the row, which RLS lets
 * its owner delete and whose index rows cascade (AD-32: Storage has no undo). Stopped between the two, the row names files that are gone:
 * the answer says it did not delete, and a second press finishes. Every answer that ends a delete carries the space as it then stands.
 */

type Stored = { doc: unknown }

/** The docs, parsed; null where any one is a doc nothing in the product could have written — the index is then left as it was */
function parsed(rows: readonly Stored[]): Record<string, ProjectDoc> | null {
  const docs: Record<string, ProjectDoc> = {}
  for (const [n, row] of rows.entries()) {
    const doc = docSchema.safeParse(row.doc)
    if (!doc.success) return null
    docs[n] = doc.data
  }
  return docs
}

/** One project's rows of the index, rewritten from its stored docs. Never throws: a failure is logged, and the next write rewrites it. */
export async function rewriteUsages(db: SupabaseClient, projectId: string): Promise<boolean> {
  try {
    // on the caller's own session: another account's project is no row, and nothing of its index is touched; the owner is the row's
    const { data, error } = await db.from('projects').select('user_id, project_templates(doc)').eq('id', projectId).maybeSingle<{ user_id: string; project_templates: Stored[] | null }>()
    if (error || data === null) {
      if (error) console.error('assets: a project\'s docs could not be read for the index', { code: error.code })
      return false
    }
    const docs = parsed(data.project_templates ?? [])
    if (docs === null) {
      console.error('assets: a stored doc did not parse, so the index was left as it was')
      return false
    }
    return await writeUsages(data.user_id, projectId, imagesNamed(docs))
  } catch (e) {
    console.error('assets: the index could not be rewritten', { code: (e as { code?: string } | null)?.code })
    return false
  }
}

/** A project as S10c lists it: its square's colours (`placeholderFor`, as its card wears them), and the sections that place the image */
export type Using = { id: string; name: string; pack: { accent: string; surface: string }; sections: string[] }

type Answer<T> = { status: 200; body: T } | { status: 502; body: null }

/** THE WINDOW'S CHECK — the index's projects for `id`, and `also` (the projects this browser's own copy names it in), each read on the
 *  caller's own session, so an id of another account's project is no row. Their sections are read from their stored docs. */
export async function answerUsage(db: SupabaseClient, id: string, also: readonly string[]): Promise<Answer<{ projects: Using[] }>> {
  const index = await db.from('asset_usages').select('project_id').eq('asset_id', id)
  if (index.error) return unread('the index could not be read', index.error)
  const ids = [...new Set([...(index.data as { project_id: string }[]).map((r) => r.project_id), ...also])]
  const projects: Using[] = []
  for (let n = 0; n < ids.length; n += IDS_AT_ONCE) {
    const { data, error } = await db.from('projects').select('id, name, style_pack, project_templates(doc)').in('id', ids.slice(n, n + IDS_AT_ONCE))
    if (error) return unread('the projects could not be read', error)
    for (const p of data as { id: string; name: string; style_pack: unknown; project_templates: Stored[] | null }[]) {
      const docs = Object.fromEntries((p.project_templates ?? []).flatMap((row, k) => {
        const doc = docSchema.safeParse(row.doc)
        return doc.success ? [[k, doc.data]] : []
      }))
      const { accent, surface } = placeholderFor(p.style_pack)
      projects.push({ id: p.id, name: p.name, pack: { accent, surface }, sections: sectionsNaming(docs, id) })
    }
  }
  projects.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
  return { status: 200, body: { projects } }
}

export type DeleteWorld = {
  /** the caller's own session */
  db: SupabaseClient
  userId: string
  /** the caller's plan, read or it throws (`strictPlan`), for the space the answer carries */
  plan: () => Promise<PlanId>
  /** the service role's removal (`server/asset-io.ts`) */
  remove: (paths: readonly string[]) => Promise<boolean>
}

/** THE DELETE: the files, then the row, then the space. An image already gone, or another account's, is no row: 200 with the space,
 *  and nothing touched. */
export async function answerDelete({ db, userId, plan, remove }: DeleteWorld, id: string): Promise<Answer<{ room?: Room }>> {
  const { data: row, error } = await db.from('assets').select('id, path, renditions').eq('id', id).eq('user_id', userId).maybeSingle<{ path: unknown; renditions: unknown }>()
  if (error) return unread('the image could not be read', error)
  if (row !== null) {
    const named = typeof row.renditions === 'object' && row.renditions !== null ? Object.values(row.renditions) : []
    // only what the row names, and only inside the caller's own folder: anything else is not this caller's to remove
    const files = [...new Set([row.path, ...named])].filter((o) => inFolder(userId, o))
    if (!(await remove(files))) return { status: 502, body: null }
    const gone = await db.from('assets').delete().eq('id', id).eq('user_id', userId)
    if (gone.error) return unread('the row could not be deleted', gone.error)
  }
  const room = await readRoom({ db, plan })
  return { status: 200, body: room === null ? {} : { room } }
}

/** Logged by its code, never the message or an id: logs carry no user content */
function unread(what: string, error: { code?: string }): { status: 502; body: null } {
  console.error(`assets: ${what}`, { code: error.code })
  return { status: 502, body: null }
}
