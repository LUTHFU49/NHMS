# NHHMS — Admin Users & Content Management Upgrade

Cumulative upgrade applied on 2026-08-17.

## Added
- New `/dashboard/users` admin workspace.
- Search profiles by name, phone, or user ID.
- Filter users by existing `user_roles` roles.
- Show landlord verification state from the existing `landlords` table.
- Show property/listing count from the existing `properties` table.
- Admin quick links to verification, properties/bookings, operations and audit.
- Added Users & Content navigation to the admin dashboard.

## Database
No SQL migration required. This is a read/monitoring surface over existing tables and does not add or change schema.

## Safety
No user deletion, suspension, or role mutation is performed from the new page because the existing schema does not expose a dedicated account-status field and privileged role mutation should be implemented server-side with explicit audit logging.
