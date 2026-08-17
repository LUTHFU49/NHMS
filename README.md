# Nyeri Home Finder

Enterprise Nyeri House Hunting Management System Prompt



Develop a production-ready, enterprise-grade web application called Nyeri House Hunting Management System (NHHMS). The system should exclusively serve Nyeri County, Kenya, and provide a secure, centralized platform for managing house listings, landlords, house hunters, tenants, bookings, inspections, payments, and analytics.



Primary Objectives



- Provide verified and trustworthy house listings.

- Eliminate duplicate or fraudulent listings.

- Ensure high data integrity, security, and accountability.

- Support future expansion to other counties without redesigning the system.



Technology Stack



- Backend: Laravel 12 (PHP 8.4+)

- Frontend: React + TypeScript

- Styling: Tailwind CSS

- Database: PostgreSQL with PostGIS

- API: RESTful API

- Authentication: Laravel Sanctum

- Maps: OpenStreetMap or Google Maps

- Payments: Safaricom M-Pesa Daraja API

- File Storage: Local during development, cloud-ready for production

- Version Control: Git & GitHub



User Roles



- Super Admin

- Regional Admin

- House Hunter

- Landlord

- Tenant

- Auditor



Implement role-based access control (RBAC), where every role has only the permissions it requires.



Modules



Authentication



- Registration

- Login

- Email verification

- Password reset

- Two-factor authentication (optional)

- Session management



User Management



- User profiles

- Role assignment

- Permission management

- Account activation/deactivation



Landlord Management



- Register landlords

- Manage landlord profiles

- Link landlords to properties

- Property ownership records



House Hunter Management



- Register house hunters

- Assign houses

- Track commissions

- Performance reports



Estate Management



Include Nyeri estates such as:



- King'ong'o

- Ruring'u

- Majengo

- Skuta

- Kamakwa

- Nyeri Town

- Other estates (admin-manageable)



Property Management



Store:



- Property ID

- House code

- House number

- Estate

- GPS coordinates

- House type

- Bedrooms

- Bathrooms

- Rent

- Deposit

- Service charge

- Availability

- Water reliability

- Electricity

- Internet availability

- Parking

- Security features

- Description

- Images

- Video tour

- Verification status



Verification Module



- Property inspections

- Verification reports

- Verification photos

- Verification date

- Verified by

- Verification history



Search Module



Search by:



- Estate

- Rent range

- House type

- Bedrooms

- Water availability

- Security

- Parking

- Distance from Nyeri Town

- Verified properties only

- Nearby schools, hospitals, markets



Booking Module



- Request viewing

- Approve booking

- Cancel booking

- Viewing schedule

- Booking history



Payment Module



- M-Pesa integration

- Booking fees

- Commission tracking

- Payment history

- Receipts



Notifications



- Email

- SMS

- In-app notifications



Reporting



Generate:



- Occupancy reports

- Vacant houses

- Estate reports

- Revenue reports

- House hunter performance

- Booking reports

- Landlord reports

- User activity reports



Dashboard



Provide statistics such as:



- Total houses

- Available houses

- Occupied houses

- New bookings

- Monthly revenue

- Most searched estates

- Recently verified properties



Audit Logging



Record:



- User

- Action

- Previous value

- New value

- Timestamp

- IP address (where appropriate)



No important records should be permanently deleted. Use soft deletes or archive records instead.



Database Requirements



Use:



- Primary keys

- Foreign keys

- Unique constraints

- Check constraints

- Transactions

- Indexes

- Database views where useful



Prevent duplicate house listings and maintain referential integrity.



Security



- Password hashing

- CSRF protection

- XSS protection

- SQL injection prevention

- API authentication

- Input validation

- Rate limiting

- Secure file uploads

- HTTPS-ready

- Backup and recovery support



Non-Functional Requirements



- Mobile responsive

- High performance

- Scalable architecture

- Modular design

- Clean code

- SOLID principles

- Repository pattern

- Comprehensive documentation

- Automated testing support

- API documentation

- Accessible UI



Deliverables



Produce:



1. Software Requirements Specification (SRS)

2. System Architecture

3. ER Diagram

4. Database Schema

5. Use Case Diagram

6. Class Diagram

7. Sequence Diagrams

8. API Documentation

9. UI/UX Design

10. Complete Laravel Backend

11. Complete React Frontend

12. Database Migrations

13. Seeders

14. Unit and Integration Tests

15. Deployment Guide

16. User Manual

17. Administrator Manual



The final system should be production-ready, maintainable, secure, scalable, and capable of serving thousands of users while ensuring the highest possible data integrity and reliability.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://nyeri-home-hub.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c0a1bf9e-c162-47ab-9eed-afc2087d0b59).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
"# NHMS" 
