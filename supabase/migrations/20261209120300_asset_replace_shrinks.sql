-- Story 8.5's Review — R-332 (the owner, 2026-12-09, Question 4, option 1): a library OVER its plan's space still swaps an image's
-- file for one no bigger. Such a replace can only free room, never take it. A library can be over after a downgrade, because Inflozo
-- never deletes for the customer (FR-K3).
--
-- `replace_asset(p_id, p_row, p_cap)` — unchanged but for its one test: a replace fits when the new files weigh no more than the old
-- (`stored_bytes`), OR when the total minus the old plus the new is within `p_cap`, as before. A bigger file is still refused while
-- that sum passes the cap: {"replaced": false, "used"}. A `stored_bytes` that is not there fits neither and is refused, as before
-- (`is not true`). The lock, `for update`, `gone`, the columns it moves and its answers are 20261209120200's.
-- `sign` already let such a file through (`more` ≤ 0 is never more than the room left, `server/asset-upload.ts`); before this, the
-- swap then refused it and the customer read "needs -50 KB more".
--
-- Pushed ALONE, before anything that relies on it (R-99): nothing in CI runs a migration.
-- RE-RUNNABLE: `create or replace`, `revoke` and `grant`. COMMENTS LIVE OUTSIDE THE BODY: the RLS gate diffs these migrations against
-- SCHEMA.sql through pg_dump.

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
  if (v_row.stored_bytes <= v_old.stored_bytes or v_used - v_old.stored_bytes + v_row.stored_bytes <= p_cap) is not true then
    return jsonb_build_object('replaced', false, 'used', v_used);
  end if;

  update public.assets
     set path = v_row.path, renditions = v_row.renditions, hash = v_row.hash, mime = v_row.mime, w = v_row.w, h = v_row.h,
         bytes = v_row.bytes, stored_bytes = v_row.stored_bytes, source_mime = v_row.source_mime,
         source_bytes = v_row.source_bytes, renditions_version = default, replaced_at = now()
   where id = p_id;
  return jsonb_build_object('replaced', true, 'used', v_used - v_old.stored_bytes + v_row.stored_bytes);
end $$;

revoke execute on function public.replace_asset(uuid, jsonb, bigint) from public, anon, authenticated;
grant  execute on function public.replace_asset(uuid, jsonb, bigint) to service_role;

notify pgrst, 'reload schema';
