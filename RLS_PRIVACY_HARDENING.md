# NHHMS RLS & Privacy Hardening

This cumulative upgrade tightens direct client mutations for bookings, payments and audit logs.

## Run in Lovable Cloud

Run `supabase/migrations/20260817190000_nhhms_rls_privacy_hardening.sql` once.

Expected result: `Query succeeded. No rows returned`.

## Policy

- Booking creation: `request_property_viewing()`
- Landlord booking transitions: `landlord_update_booking_status()`
- House-hunter cancellation: `requester_cancel_booking()`
- Payment finalization: server/service role only
- Audit history: no client update/delete

No existing tables are replaced.
