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

The server loads `.env` from the backend project directory, even when launched from another working directory. Configure MySQL with either `DATABASE_URL` or the discrete `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` variables. When both forms are present, `DATABASE_URL` takes precedence. The API listens on the host-provided `PORT`, falling back to `5000`; locally, it is available at `http://localhost:5000`.

For Render/Railway, set `JWT_SECRET` to a unique random value of at least 32
characters; production startup fails if it is missing, a placeholder, or too
short. Configure
`FRONTEND_ORIGIN` as a comma-separated list of deployed frontend origins, for
example `https://your-app.vercel.app,https://your-domain.com`. Origins are
normalized and matched exactly. In development the default CORS origins are
`http://localhost:5173` and `http://127.0.0.1:5173`. Serve the production
frontend and API over HTTPS.

The health endpoint is `GET /api/health`; it returns `200` when the database is
reachable and `503` when it is not.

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

Event reminder offsets may be `0`, `15`, `60`, or `1440` minutes, or `null` for
no reminder. A non-null reminder offset requires a valid `event_time`; this is
validated for both event creation and updates.

Recurring custom holidays may use Pagume 6, which is shown only in Ethiopian
leap years. Pagume days 7 and later are rejected.
