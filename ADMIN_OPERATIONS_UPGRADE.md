# NHHMS Admin Operations Upgrade

Added a dedicated `/dashboard/operations` admin control center.

## Included
- Live platform overview metrics
- Payment activity monitoring using the existing `payments` table
- Recent reviews monitoring using the existing `property_reviews` schema
- Recent bookings monitoring
- Quick links to verification, properties/bookings, reports and audit log
- Manual refresh
- Responsive premium UI

## Database
No migration is required. This upgrade reads the existing tables only and does not change the database schema.

## Important
Admin RLS must already allow the authenticated admin account to read the relevant operational tables. No service-role key is used in the browser.
