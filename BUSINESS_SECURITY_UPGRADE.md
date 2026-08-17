# NHHMS — Business Action Security Upgrade

This upgrade is cumulative with all previous NHHMS work.

## What changed

Privileged business actions are now enforced by PostgreSQL RPCs rather than relying only on frontend `.update()` / `.insert()` calls.

### Protected actions

- `request_property_viewing(...)` — validates authentication, verified/available property status, contact phone and duplicate active requests before creating a booking.
- `landlord_update_booking_status(...)` — verifies that the authenticated landlord owns the property's landlord account and enforces valid booking state transitions.
- `admin_set_landlord_verification(...)` — verifies administrator privileges before changing landlord verification.
- `admin_set_property_verification(...)` — verifies administrator privileges and atomically updates property verification plus the verification record.

The frontend now uses these RPCs for the corresponding booking, landlord-verification and property-verification actions.

## Lovable Cloud migration

Run once in Lovable Cloud → SQL Editor:

`supabase/migrations/20260817180000_nhhms_business_action_security.sql`

Expected result: `Query succeeded. No rows returned`.

## Important

No tables are replaced and no new business tables are introduced. The migration uses the existing `properties`, `bookings`, `landlords`, `verifications`, `user_roles` and `audit_logs` model.
