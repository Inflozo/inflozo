import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { darkOverrideTally } from '@inflozo/section-runtime'
import { namesOf, templateKeyOf } from '@/lib/editor'
import { siteAccentOf } from '@/lib/style-pack'
import {
  boundLabels, liveHolder, orderedDocs, packInForce, placedControls, promotable, rowStates, SETTING_COLUMNS, siteBasics, storedSettings,
} from '@/lib/theme-settings'
import { supabaseServer } from '@/lib/supabase/server'
import { editorData, projectOf } from '../../(editor)/read'
import { ThemeSettings } from '../theme-settings'

/* THEME SETTINGS (R-131, owner 2026-09-18) — `/projects/<id>/settings`, the URL scheme's ONE non-canvas segment.
   It holds D6a's project-mode block and the project-level "Clear dark overrides" row, and nothing else that screen
   draws; `theme-settings.tsx` carries the rest of that reasoning.

   IT IS A SIBLING OF THE `(editor)` GROUP, not a child of the editor. `projects/[id]/layout.tsx` used to render the
   Editor for every child segment, so a page nested there came up inside the editor's bar, Layers, canvas and
   Controls; the editor descended into `(editor)/` (a route group, so no URL moved) and this sits beside it. The 404
   guard stayed in `[id]/layout.tsx`, above both children and above every Suspense boundary, which is where R-98's
   second effect requires it — so `projectOf` here is the same `cache`d row and its `notFound()` is unreachable.

   A STATIC SIBLING OF `[template]`, which Next resolves first, so `canvasFromSegment` is never asked about
   `settings` and Story 5.5's synchronous-refusal finding is untouched.

   THE COUNT IS DERIVED FROM THE DOCS (standing rule 4), through `editorData` — the same read the editor makes, which
   parses every doc through AD-27's one schema and checks every design against the library, so the count cannot be
   built on a doc the editor would refuse. Note that nothing writes `project_templates` before Story 5.8: until then
   an override made on the canvas is session state, so this count reads what is STORED and reads 0 on a project whose
   overrides have never been saved. That is 5.8's missing half, not a wrong count.

   STORY 7.9 — THE REST OF D6a, read here beside it: `posts_per_page` off the same cached row; the project's custom
   settings through the caller's own session (RLS), each through `storedSettings`; the controls the Promote form offers,
   derived from the same `editorData` docs (`placedControls`, every synthesized doc skipped — no row binds to one); the linked
   site's title, logo and accent for Site basics, read and never written (AD-10's P8); and the lock's live holder, so a
   tab reading along draws every editing control greyed (R-192).

   STORY 7.10 — and the project's pack in force (the accent's start and its row), each row's state and start from the
   runtime's one module over the same stored docs (`rowStates`, `bindingState`), and `?promote=` — the editor's ↗ naming
   what the form opens on. The parameter is handed down as it came and compared with the ids the form offers, never
   parsed into markup.

   STORY 7.12 — THE PAGE IS D6a's FIRST OF TWO, under `settings/layout.tsx`, which draws the back arrow, the heading and
   D6a's rail above both pages' boundaries. It sits in the `(theme)` route group (no URL moved) so its `loading.tsx` stands
   over this route alone and not over Translations beside it (`busy.test.ts`).

   STORY 7.28 — and D6a's Credits row: the stored switch off the same cached row and the plan `editorData` already resolved
   (AD-28: a failed read draws Free's greyed row, the display's safe side; the compile reads its own, `editsRead`). */

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const project = await projectOf((await params).id)
  return {
    title: project ? `${project.name} · Theme settings — Inflozo` : 'Page not found · Inflozo',
    robots: { index: false, follow: false },
  }
}

export default async function ThemeSettingsPage({ params, searchParams }: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { id } = await params
  const asked = (await searchParams).promote
  const project = await projectOf(id)
  if (!project) notFound()
  const sb = await supabaseServer()
  const [{ docs, entries, synthesized, lock, preset, packs, ownPacks, templates, plan }, settingsRead, siteRead] = await Promise.all([
    editorData(id),
    sb.from('custom_settings').select(SETTING_COLUMNS).eq('project_id', id).order('position').order('created_at'),
    project.linked_site_id === null ? null : sb.from('sites').select('url, title, site_settings').eq('id', project.linked_site_id).maybeSingle(),
  ])
  if (settingsRead.error) throw new Error(`the project's theme settings could not be read (${settingsRead.error.code})`)
  // a failed site read is the three rows unread ("Not set in Ghost"), never a black page over values Ghost owns
  if (siteRead?.error) console.error('projects/settings: the linked site could not be read', { code: siteRead.error.code })
  const settings = storedSettings(settingsRead.data)
  const skip = new Set(synthesized.map(templateKeyOf))
  const pack = packInForce(preset, packs, ownPacks)
  const placed = placedControls(docs, entries, skip, pack, namesOf(templates))

  return (
    <ThemeSettings
      projectId={id}
      darkEnabled={project.dark_enabled !== false}
      // Story 9.1a (R-344): remembered overrides counted too, and how many only remembered
      overriddenSections={darkOverrideTally(Object.values(docs), (designId) => entries[designId])}
      postsPerPage={project.posts_per_page}
      basics={siteRead === null ? null : siteBasics(siteRead.data, siteAccentOf(siteRead.data?.site_settings))}
      settings={settings}
      controls={promotable(placed, settings)}
      bound={boundLabels(placed, settings)}
      states={rowStates(settings, orderedDocs(docs, skip), entries, pack)}
      promote={typeof asked === 'string' ? asked : null}
      holder={liveHolder(lock)}
      credit={{ enabled: project.credit_enabled !== false, plan }}
    />
  )
}
