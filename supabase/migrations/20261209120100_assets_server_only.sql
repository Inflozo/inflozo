-- Story 8.3 — the `assets` bucket becomes the server's alone (AD-32, DW-437).
--
-- ⚠️ PUSHED WITH `20261209120000_asset_quota.sql` AND APPLIED LATER: at the story's REVIEW, once the Dev deployment is
-- READY. Until then production's code signs, lists and removes an image on the customer's own session, so dropping the
-- policy first would stop every upload and every tile, which is what R-99 exists to prevent. Story 8.3's code goes through
-- the service role, and works with the policy or without it.
--
-- `assets_owner` let a signed-in customer's own token write, overwrite, list, read and delete anything in its own folder
-- of the bucket, beside the app: bytes no row counted, or a counted file swapped for a larger one. With no policy, RLS on
-- `storage.objects` refuses all five, and the only way in is a link the server signed. It also leaves the token of an ENDED
-- session nothing to reach there: R-223's guard covers PostgREST and not Storage.
--
-- The RLS gate's schema diff reads `public` and `private` alone, so it cannot see this; `RLS-TEST.sql` asserts it.
-- RE-RUNNABLE: `drop … if exists`.

drop policy if exists assets_owner on storage.objects;
