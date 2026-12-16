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

```env
VITE_API_URL=http://localhost:5000
```

Copy `.env.example` to `.env` to set the API root. Vite reads `VITE_` variables at startup, so restart the dev server after changing them. A custom API URL can be used for a separately hosted API, but it must be allowed by the backend's `FRONTEND_ORIGIN` configuration.

## Features

- Ethiopian calendar month view with Ethiopian, Ge’ez, and Gregorian day numbers, holiday labels, and event indicators.
- Month/year navigation, a 13-month selector including Pagume, and a Today shortcut.
- Gregorian ↔ Ethiopian date conversion using the backend calendar engine.
- Annual holiday list with Gregorian equivalents and Bahire Hasab year values.
- Create an account or sign in to create, edit, and delete private dated events with categories, start times, and configurable reminder offsets.
- Search upcoming events, edit or delete them, and export a JSON backup of your private events and custom holidays.
- Monitor online/offline and API synchronization status in the top bar.
- Create, edit, and delete recurring custom holidays scoped to the signed-in account.
- Use custom holidays in the monthly calendar and annual holiday list.
- Switch the complete interface between English and Amharic.
- Choose Normal, Bright, or Dark themes; the selection persists in browser storage.
- Install Melkam as a standalone app on supported desktop and mobile browsers.
- Use cached static app files and public calendar calculations while offline; private authenticated data is never cached by the service worker.

## Commands

```sh
npm run dev      # Start the Vite development server
npm run build    # Create a production build in dist/
npm run preview  # Preview the production build
```

The frontend supports self-service sign up and sends bearer tokens for all private data requests. The seeded account (`abebe@example.com` / `password`) is available for local testing. See the backend README and database schema for API and database setup.

Production PWA installation requires serving the built app over HTTPS (localhost is allowed for development). On iOS, use Safari's Share menu and choose **Add to Home Screen**; supported browsers on Android and desktop can use the **Install app** button.

The language and theme controls are available in the top bar. Amharic mode localizes navigation, calendar labels, date converter, login, event management, custom holidays, and holiday views.
