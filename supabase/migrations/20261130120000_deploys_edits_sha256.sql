-- Story 7.27c — `deploys.edits_sha256`: a fingerprint of everything the customer edits, as this artefact compiled it.
--
-- FR-C5's compatibility redeploy re-ships a design that already ran, with no edit lock and no FR-J14 confirm — but only when
-- the project holds no unshipped change since drift's baseline (R-287: the newest upload Ghost accepted). `inputs_sha256`
-- cannot answer that: it hashes the app's release, the Ghost version and the theme's number in, so it moves with every app
-- deploy and with the very Ghost upgrade that prompts a fix. This column hashes only the rows the customer edits
-- (`editsHash` over `editsRead`, `apps/web/server/deploy/project-input.ts`), so it survives both.
--
-- Written by the server alone, with the artefact at Pre-flight and at a stale re-make, and cleared with the rest at the
-- re-make's reset. NO NEW GRANT, as for 7.18a's `inputs_sha256`: `authenticated` holds a table-wide SELECT on `deploys`
-- (RLS scoping the rows to its own) and no INSERT or UPDATE on it (AD-8).
--
-- NO BACKFILL: a row written before this story is null, and null is never equal — the safe side, the ordinary deploy, asked.
--
-- Pushed ALONE, before the code that writes it (R-99): nothing in CI runs a migration.
-- RE-RUNNABLE: `add column if not exists`; `comment on` replaces.

alter table public.deploys add column if not exists edits_sha256 text;

comment on column public.deploys.edits_sha256 is
  'FR-C5 (Story 7.27c): SHA-256 over the canonical JSON of the rows the customer edits, as this artefact compiled them (editsHash over editsRead) — never the Ghost version, the theme''s number or name, or the RTL acknowledgement. A redeploy is a compatibility redeploy only while the project''s fingerprint equals its baseline''s. Null before 7.27c, and null is never equal; written only by the server, select-only to the client (AD-8).';

notify pgrst, 'reload schema';
