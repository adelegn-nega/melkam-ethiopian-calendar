# Ethiopian Calendar Database

Standalone MySQL schema and sample data for the Ethiopian Calendar ecosystem.

## Requirements

- MySQL 8.0+

## Setup

From this directory, load the schema and seed rows:

```sh
mysql -u root -p < schema.sql
```

The script creates `ethiopian_calendar_db` using `utf8mb4_unicode_ci`. The sample account is `abebe@example.com`; its sample password is `password` (the hash is bcrypt-compatible). The backend connects to this database using its own `.env` configuration.

Existing databases created before user-owned custom holidays must run
`migrations/001_scope_custom_holidays_to_users.sql` once before upgrading the
backend. Existing custom holiday rows are assigned to the seeded account. Run
`migrations/002_repair_seed_password.sql` to repair the old sample hash without
overwriting a password that was changed after setup.

Existing databases must run `migrations/003_event_time_and_reminder_offset.sql`
once to add event start times and reminder offsets. Existing `reminder_time`
values are preserved; new events use `event_time` and
`reminder_offset_minutes` (`0`, `15`, `60`, or `1440` minutes before the event).
