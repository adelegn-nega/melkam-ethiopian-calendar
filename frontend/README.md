# Melkam — Ethiopian Calendar

Melkam is a standalone React + Vite frontend for the Ethiopian Calendar ecosystem. It presents Ethiopian and Gregorian dates together, with an interactive monthly calendar, a two-way date converter, annual holidays and Bahire Hasab, and an event/reminder manager.

## Requirements

- Node.js 18+
- The Ethiopian Calendar API running at `http://localhost:5000` (see `ethiopian-calendar-backend`)

## Run locally

```sh
npm install
npm run dev
```

Vite serves the app at `http://localhost:5173`. API requests use `VITE_API_URL` (default `http://localhost:5000`) and append `/api` automatically:

To start the backend and frontend together from the repository root, run
`.\start-dev.ps1`. It reuses healthy services, waits for the API and MySQL health
check plus the Vite page to respond, and opens windows only for services that
are not already running. The backend runs without watch mode; Vite's default
file watcher excludes `node_modules`.

```env
VITE_API_URL=http://localhost:5000
```

Copy `.env.example` to `.env` to set the API root. Vite reads `VITE_` variables at startup, so restart the dev server after changing them. A custom API URL can be used for a separately hosted API, but it must be allowed by the backend's `FRONTEND_ORIGIN` configuration.

## Features

- Ethiopian calendar month view with Ethiopian, Ge’ez, and Gregorian day numbers, holiday labels, and event indicators.
- Live local and Ethiopian-convention clocks in the Today summary card, plus compact event-title badges in the calendar grid.
- Month/year navigation, a 13-month selector including Pagume, and a Today shortcut.
- Gregorian ↔ Ethiopian date conversion using the backend when online and the local calendar engine offline.
- Annual holiday list with Gregorian equivalents and Bahire Hasab year values.
- Bahire Hasab values are labeled in both languages with expandable calculation formulas; movable feasts are identified in the holiday list.
- Create an account or sign in to create, edit, and delete private dated events with categories, start times, and configurable reminder offsets.
- Opt in to browser notifications or in-app reminder toasts for upcoming events while Melkam is open. Browser permission is requested only after enabling reminders; notifications are not delivered after the app is closed.
- Search and filter upcoming events by category, edit or delete them, and export a JSON backup of your private events and custom holidays.
- Monitor online/offline and API synchronization status in the top bar.
- Create, edit, and delete recurring custom holidays scoped to the signed-in account.
- Pagume 6 custom holidays are retained for leap years only; Pagume 7 and later are rejected.
- Use custom holidays in the monthly calendar and annual holiday list.
- Switch the complete interface between English and Amharic.
- Choose Normal, Bright, or Dark themes; the selection persists in browser storage.
- Install Melkam as a standalone app on supported desktop and mobile browsers.
- The production service worker precaches the app shell and lazy-loaded views, and caches public calendar API responses network-first.
- Compute calendar dates, holidays, Bahire Hasab, and date conversions locally when offline. Per-account event and custom-holiday snapshots are stored in browser storage, with create/update/delete changes queued for automatic sync after reconnecting; private data is not cached by the service worker.

## Commands

```sh
npm run dev      # Start the Vite development server
npm run build    # Create a production build in dist/
npm run preview  # Preview the production build
npm test         # Run frontend unit tests
```

The frontend supports self-service sign up and sends bearer tokens for all private data requests. The seeded account (`abebe@example.com` / `password`) is available for local testing. See the backend README and database schema for API and database setup.

Reminder times use the browser's local timezone. A reminder offset requires an event start time; reminders that are already stale are skipped.

Production PWA installation requires serving the built app over HTTPS (localhost is allowed for development). On iOS, use Safari's Share menu and choose **Add to Home Screen**; supported browsers on Android and desktop can use the **Install app** button.

The language and theme controls are available in the top bar. Amharic mode localizes navigation, calendar labels, date converter, login, event management, custom holidays, and holiday views.
