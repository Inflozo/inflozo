-- Story 7.30 — `deploys.binding_opened_at` and `deploys.binding_nudged_at`: FR-I6's post-deploy template checklist.
--
-- A deploy that ships a `custom-*.hbs` no route names writes one `template_binding_checklist` row per such file (the table and
-- `deploys.emitted_custom_templates` already exist, 2026-09-04). These two stamps serve the one reminder FR-I6 allows:
-- - `binding_opened_at` — the first time the checklist card was drawn in front of the user (the deploy wizard's Live ending,
--   the Template switcher's dialog, or the site card on Sites), stamped by the server where it is null;
-- - `binding_nudged_at` — the compare-and-set claim `prune-artifacts`' fourth pass takes BEFORE it inserts the one `deploy`
--   notification for a live deploy whose checklist is unopened and unticked a day after it went live, so no run writes two.
--
-- Written by the server alone. NO NEW GRANT, as for 7.27c's `edits_sha256`: `authenticated` holds a table-wide SELECT on
-- `deploys` (RLS scoping the rows to its own) and no INSERT or UPDATE on it (AD-8).
--
-- NO BACKFILL: both are null on every earlier row. The nudge's candidates also need a checklist row, and no earlier deploy has one.
--
-- Pushed ALONE, before the code that writes it (R-99): nothing in CI runs a migration.
-- RE-RUNNABLE: `add column if not exists`; `comment on` replaces.

alter table public.deploys add column if not exists binding_opened_at timestamptz;
alter table public.deploys add column if not exists binding_nudged_at timestamptz;

comment on column public.deploys.binding_opened_at is
  'FR-I6 (Story 7.30): when the template checklist card was first drawn in front of the user for this deploy (the Live ending, the Template switcher''s dialog or the Sites card), set by the server only where null. An opened checklist is never nudged. Null before 7.30; written only by the server, select-only to the client (AD-8).';
comment on column public.deploys.binding_nudged_at is
  'FR-I6 (Story 7.30): the claim prune-artifacts takes before writing the one deploy notification for a live deploy whose checklist is unopened and unticked a day after activated_at; a compare-and-set from null, so no run writes two. Null before 7.30; written only by the server, select-only to the client (AD-8).';

notify pgrst, 'reload schema';
