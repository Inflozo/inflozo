-- Story 8.3 — FR-K3's image space: what is used, the one insert that may add to it, and what no image accounts for.
--
-- `assets_used()` — the CALLER's own total of `assets.stored_bytes` (AD-32: every size kept of every image, and nothing
-- else). A function because PostgREST answers no sum and a thousand rows at most. SECURITY INVOKER: RLS already says whose
-- rows they are, and the `where` says it again. The meter reads it, and so does the first check of an upload.
--
-- `add_asset(p_row, p_cap)` — the upload's one insert, in `pin_version`'s shape: the route reads the plan's limit through
-- `plan.ts` (AD-28) and hands it in, and the database adds up and inserts in ONE serialized step (an advisory lock per
-- account), so two uploads at once cannot both take the last of the room. It answers {"added", "used"}: whether the row
-- was written, and the account's total as it then stands, which is the number the meter shows next. Exactly the cap fits.
-- A total or a cap that is not a number adds nothing. The unique index still refuses a duplicate with 23505, as it did.
-- SECURITY INVOKER and the service role's alone: the client may not insert an `assets` row at all.
--
-- `uncounted_asset_objects(p_before, p_limit)` — the names in the `assets` bucket made before `p_before` that no row's
-- `renditions` holds, oldest first: an upload abandoned part-way (DW-437). `prune-artifacts` hands them to the Storage API,
-- since SQL may not delete an object. BY NAME AND NEVER BY FOLDER, because Story 8.5's replace keeps a row and changes its
-- files. A `renditions` that is not an object raises, which stops the pass rather than widening it. SECURITY DEFINER,
-- because SCHEMA.sql §12 allows no invoker function in `public` that touches `storage`; the service role's alone.
--
-- Pushed ALONE, before the code that calls it (R-99): nothing in CI runs a migration. The second file of this story,
-- `20261209120100_assets_server_only.sql`, is pushed with this one and applied LATER; its header says when.
-- RE-RUNNABLE: `create or replace`, `revoke` and `grant` are idempotent by shape.
-- COMMENTS LIVE OUTSIDE THE BODY: the RLS gate diffs these migrations against SCHEMA.sql through pg_dump.

create or replace function public.assets_used()
returns bigint
language sql stable security invoker set search_path = public as $$
  select coalesce(sum(stored_bytes), 0)::bigint from public.assets where user_id = (select auth.uid())
$$;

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

  insert into public.assets(id, user_id, path, display_name, bytes, stored_bytes, mime, w, h, hash, renditions)
    values (v_row.id, v_row.user_id, v_row.path, v_row.display_name, v_row.bytes, v_row.stored_bytes, v_row.mime,
            v_row.w, v_row.h, v_row.hash, v_row.renditions);
  return jsonb_build_object('added', true, 'used', v_used + v_row.stored_bytes);
end $$;

create or replace function public.uncounted_asset_objects(p_before timestamptz, p_limit int)
returns setof text
language sql stable security definer set search_path = '' as $$
  select o.name from storage.objects o
   where o.bucket_id = 'assets' and o.created_at < p_before
     and not exists (
       select 1 from public.assets a cross join lateral jsonb_each_text(a.renditions) r where r.value = o.name)
   order by o.created_at, o.name
   limit p_limit
$$;

revoke execute on function public.assets_used() from public, anon;
grant  execute on function public.assets_used() to authenticated;

revoke execute on function public.add_asset(jsonb, bigint) from public, anon, authenticated;
grant  execute on function public.add_asset(jsonb, bigint) to service_role;

revoke execute on function public.uncounted_asset_objects(timestamptz, int) from public, anon, authenticated;
grant  execute on function public.uncounted_asset_objects(timestamptz, int) to service_role;

notify pgrst, 'reload schema';
