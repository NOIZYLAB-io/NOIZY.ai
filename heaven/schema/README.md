# Database Schema

## Setup

Run migrations against your D1 database:

```bash
# Local development
wrangler d1 execute DB --local --file=./schema/001_initial.sql

# Production
wrangler d1 execute DB --file=./schema/001_initial.sql
```

## Tables

### Repairs System
- `repairs` - Main repair tickets
- `repair_timeline` - Public status updates and events
- `repair_notes` - Internal admin notes

### Email System
- `emails` - Incoming emails log
- `email_log` - Outgoing emails log
- `newsletter_subscribers` - Newsletter subscription list

### Bookings System
- `bookings` - Appointment scheduling

### Admin
- `settings` - Key-value settings store
- `admin_log` - Admin activity audit log

## Migrations

Migrations are numbered sequentially:
- `001_initial.sql` - Initial schema setup

To add new migrations, create files like `002_add_feature.sql`.
