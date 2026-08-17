# NHHMS Reputation & Trust System

This upgrade adds a presentation and analytics layer over the existing NHHMS verification, bookings and `property_reviews` data.

## Added
- Property reputation panel on property details pages.
- NHHMS trust score (0–100) based on verified property, verified landlord, review rating, response rate and completed-viewing rate.
- Rating and review count display.
- Landlord response-rate signal.
- Completed-viewing rate signal.
- Trust badges for verified property and landlord.
- Graceful empty state when reputation activity is not yet available.

## Database
No migration is required. The feature reads the existing `property_reviews`, `bookings`, `properties` and `landlords` data.

## Important
The existing review schema is preserved:
- property_id
- reviewer_id
- rating
- comment
- created_at
- updated_at

No `booking_id`, `title`, `body`, or `status` columns are introduced.
