# NHHMS Messaging + Notification Upgrade

## Applied
- Added real-time `messages` table migration with RLS and Supabase Realtime publication.
- Added authenticated `/messages` conversation UI.
- Added live message updates, unread handling, conversation search and property context.
- Added Message landlord CTA to My Bookings.
- Added Messages to desktop/mobile navigation and dashboard.
- Preserved existing notifications hook and real-time notification delivery.

## Required database step
Run:
`supabase/migrations/20260817120000_nhhms_messaging.sql`

No existing tables are deleted or replaced.

# NHHMS Smart Property Alerts Upgrade
- Added smart saved-search management to the house hunter workspace.
- Added alert pause/resume, delete, criteria summary, last-alert timestamp and open-search actions.
- Added a database trigger that matches newly verified/available properties against enabled saved searches and creates a notification.
- Uses the existing `saved_searches`, `properties`, `estates` and `notifications` tables; no replacement tables.
- Required SQL: `supabase/migrations/20260817160000_nhhms_smart_property_alerts.sql`
