# NHHMS — Production Security & Account Management

This upgrade is cumulative with all previous NHHMS work.

## What changed

- Added `profiles.account_status` with `active` / `suspended` states.
- Added optional moderation reason and status-change timestamp.
- Added a server-side `admin_set_account_status(target_user_id, new_status, reason)` RPC.
- The RPC verifies the caller using the existing `is_admin()` role function.
- Administrators cannot suspend themselves.
- Regional admins cannot moderate administrator accounts; Super Admins are required for that action.
- Account status changes are written to `audit_logs`.
- A database trigger prevents ordinary users from changing their own moderation status.
- The authenticated route checks account status before rendering protected pages.
- Suspended users are signed out and sent to the sign-in page with an explanation.
- Admin Users & Content now exposes Suspend / Reactivate controls.

## Lovable Cloud migration

Run the following migration once in Lovable Cloud SQL Editor:

`supabase/migrations/20260817170000_nhhms_security_account_status.sql`

Expected result: `Query succeeded. No rows returned`.

## Important

This does not replace any existing NHHMS tables. It extends the existing `profiles` table and uses the current `user_roles` and `audit_logs` security model.
