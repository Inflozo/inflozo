-- Story 8.5 — an image's details, and a replace of its file (FR-K6, AD-32).
--
-- `assets.source_mime`, `assets.source_bytes` — the customer's own file, before Inflozo optimized it: one of the four types an
-- upload accepts (`lib/assets.ts`' ACCEPTED), and its size. S10d's "optimized from JPG" and the struck size read them. NULLABLE,
-- because the rows made before this story never knew them; S10d then shows no chip and strikes nothing.
-- `assets.replaced_at` — when the file was last replaced; null on an image never replaced. S10d's "· replaced Dec 9, 2026", and
-- the upload's hourly count also counts a replace (`asset-upload.ts`' `tooMany`).
--
-- `assets_path_is_original` — DW-439's second form: `path` is always `renditions.original`, so it can never name a file the
-- nightly pass may take (`uncounted_asset_objects` reads `renditions` alone, and is unchanged). Read on production first, through
-- the pooler on the owner's go (2026-12-09): 7 rows of 7 already held it. A row with no `original` at all compares NULL and
-- passes, as a CHECK does; the server writes both from one map (`asset-upload.ts`), and only the service role may insert.
--
-- `add_asset(p_row, p_cap)` — unchanged, except that it also inserts `source_mime` and `source_bytes`.
--
-- `replace_asset(p_id, p_row, p_cap)` — a replace's one write, in `add_asset`'s shape and under ITS lock key, so a replace and an
-- upload at the same moment cannot both take the last of the room. It takes the row `for update` where the id is `p_id` AND the
-- owner is `p_row.user_id`: none is {"gone": true}. It fits when the total minus the old row's `stored_bytes` plus the new one's is
-- within `p_cap` (exactly the cap fits); otherwise {"replaced": false, "used"}, the total as it stands. Then it moves the files'
-- columns, puts `renditions_version` back to its default and stamps `replaced_at`, and answers {"replaced": true, "used"}, the
-- total as it now stands. The row keeps its `id`, `display_name`, `user_id` and `created_at`; `asset_usages` is not touched,
-- because the image is the same image. A hash another of the account's images holds raises 23505, as an upload's does. The old
-- files are left to the nightly pass: once the row no longer names them they count against nothing (AD-32).
-- SECURITY INVOKER and the service role's alone, as `add_asset` is.
--
-- Pushed ALONE, before the code that calls it (R-99): nothing in CI runs a migration.
-- RE-RUNNABLE: `add column if not exists`, `drop constraint if exists` before its add, `create or replace`, `revoke` and `grant`.
-- COMMENTS LIVE OUTSIDE THE BODY: the RLS gate diffs these migrations against SCHEMA.sql through pg_dump.

alter table public.assets
  add column if not exists source_mime  text check (source_mime in ('image/jpeg', 'image/png', 'image/webp', 'image/svg+xml')),
  add column if not exists source_bytes bigint check (source_bytes > 0),
  add column if not exists replaced_at  timestamptz;

alter table public.assets drop constraint if exists assets_path_is_original;
alter table public.assets add constraint assets_path_is_original check (renditions ->> 'original' = path);

create or replace function public.add_asset(p_row jsonb, p_cap bigint)
returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  v_row public.assets = jsonb_populate_record(null::public.assets, p_row);
  v_used bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended('add_asset:' || v_row.user_id::text, 0));

  select coalesce(sum(stored_bytes), 0) into v_used from public.assets where user_id = v_row.user_id;
  if (v_used + v_row.stored_bytes <= p_cap) is not true then
    return jsonb_build_object('added', false, 'used', v_used);
  end if;

  insert into public.assets(id, user_id, path, display_name, bytes, stored_bytes, mime, w, h, hash, renditions,
                            source_mime, source_bytes)
    values (v_row.id, v_row.user_id, v_row.path, v_row.display_name, v_row.bytes, v_row.stored_bytes, v_row.mime,
            v_row.w, v_row.h, v_row.hash, v_row.renditions, v_row.source_mime, v_row.source_bytes);
  return jsonb_build_object('added', true, 'used', v_used + v_row.stored_bytes);
end $$;

create or replace function public.replace_asset(p_id uuid, p_row jsonb, p_cap bigint)
returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  v_row public.assets = jsonb_populate_record(null::public.assets, p_row);
  v_old public.assets;
  v_used bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended('add_asset:' || v_row.user_id::text, 0));

  select * into v_old from public.assets where id = p_id and user_id = v_row.user_id for update;
  if not found then
    return jsonb_build_object('gone', true);
  end if;

  select coalesce(sum(stored_bytes), 0) into v_used from public.assets where user_id = v_row.user_id;
  if (v_used - v_old.stored_bytes + v_row.stored_bytes <= p_cap) is not true then
    return jsonb_build_object('replaced', false, 'used', v_used);
  end if;

  update public.assets
     set path = v_row.path, renditions = v_row.renditions, hash = v_row.hash, mime = v_row.mime, w = v_row.w, h = v_row.h,
         bytes = v_row.bytes, stored_bytes = v_row.stored_bytes, source_mime = v_row.source_mime,
         source_bytes = v_row.source_bytes, renditions_version = default, replaced_at = now()
   where id = p_id;
  return jsonb_build_object('replaced', true, 'used', v_used - v_old.stored_bytes + v_row.stored_bytes);
end $$;

revoke execute on function public.add_asset(jsonb, bigint) from public, anon, authenticated;
grant  execute on function public.add_asset(jsonb, bigint) to service_role;

revoke execute on function public.replace_asset(uuid, jsonb, bigint) from public, anon, authenticated;
grant  execute on function public.replace_asset(uuid, jsonb, bigint) to service_role;

notify pgrst, 'reload schema';
