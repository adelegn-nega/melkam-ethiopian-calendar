# Ethiopian Calendar Backend

Standalone Express REST API. It communicates with the database project through MySQL and with the frontend through JSON over HTTP.

## Requirements

- Node.js 18+
- MySQL 8.0+ with the schema from `ethiopian-calendar-db/schema.sql`

## Setup and run

```sh
npm install
copy .env.example .env
npm start
```

The server loads `.env` from the backend project directory, even when launched from another working directory. Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` to match your MySQL setup; `DB_PASSWORD` must be non-empty. The API listens on `http://localhost:5000`; its development CORS origins allow `http://localhost:5173` and `http://127.0.0.1:5173`.

Set `JWT_SECRET` to a unique, high-entropy secret in production and configure
`FRONTEND_ORIGIN` to the exact deployed frontend origin(s). Serve the production
frontend and API over HTTPS.

Run calendar engine tests with `npm test`.

Available routes include:

- `/api/health`
- `/api/auth/register`, `/api/auth/login`, and `/api/auth/me`
- `/api/calendar/today`
- `/api/calendar/convert`
- `/api/calendar/bahire-hasab/:ethYear`
- `/api/calendar/month/:ethYear/:ethMonth`
- `/api/holidays/:ethYear`
- `/api/custom-holidays` (requires a bearer token; records are private to the account)
- `/api/events` (requires a bearer token from `/api/auth/login`)

The seeded account is `abebe@example.com` with password `password`. For existing
databases, apply `ethiopian-calendar-db/migrations/001_scope_custom_holidays_to_users.sql`
and `ethiopian-calendar-db/migrations/002_repair_seed_password.sql` before
starting this version. New databases should use the current `schema.sql`.

Registration requires a name (up to 150 characters), valid email address, and
password of at least 8 characters (up to 72 UTF-8 bytes). Calendar holidays,
date conversions, and Bahire Hasab remain public; authenticated calendar
responses include only the signed-in user's custom holidays.
