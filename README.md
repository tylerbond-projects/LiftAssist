# LiftAssist

A workout generator that runs in the browser, built with plain HTML, CSS and JavaScript (no frameworks, no server code).

## Features

- **Generate** a workout from your goal, time and equipment, or tap muscles on a body map.
- **Do it** from a list or in guided mode with a rest timer.
- **Log sets** and rate how each exercise felt. Suggested weights and reps go up automatically over time.
- **Build your own workouts** with your own sets, reps and rest, and create custom exercises (name, equipment, muscles worked). Built-in exercises can be renamed too.
- **Plan your week** with repeating days and saved workouts.
- **Install it** as an app on your phone or computer (Add to Home Screen / Install). Works offline once loaded.
- **Track progress** with workout history and personal records.

## Accounts and sync

People create an account with a username and password. Their data is saved on the device first (so the app works offline), then synced to a Cloudflare D1 database so it's on all their devices. People can also use the app without an account; then data stays on that device only.

- API: `src/worker.js` (runs on `/api/*`, everything else is served from `public/`)
- Database schema: `migrations/` (D1 database `liftassist-db`)
- Passwords are hashed with PBKDF2-SHA256 (100k iterations, per-user salt). Sessions are random bearer tokens; only their SHA-256 hash is stored. Failed sign-ins are rate limited.
- Accounts can be deleted in the app (Profile → Delete account), which the App Store requires.
- Privacy policy: `public/privacy.html`

## iOS app (Capacitor)

The `ios/` folder is an Xcode project that wraps `public/` as a native app (bundle id `com.tylerbond.liftassist`). The app talks to the live API.

```bash
npm install
npm run ios:sync     # copy public/ into the iOS project after any web change
npm run ios:open     # open in Xcode, then run on a simulator or your iPhone
```

## Project layout

```
public/          the site that gets deployed (and bundled into the iOS app)
src/worker.js    API: accounts, sessions, sync
migrations/      D1 database schema
ios/             Xcode project (Capacitor)
  index.html
  css/styles.css
  js/            exercises, storage, progression, generator, records, body map, app
wrangler.jsonc   Cloudflare Worker config (serves public/ as static assets)
```

## Run locally

Run the site and API together with a local database:

```bash
npx wrangler d1 migrations apply liftassist-db --local
npx wrangler dev
```

## Deploy

Hosted on Cloudflare Workers as `liftassist`. Pushes to `main` deploy automatically through Cloudflare Workers Builds. After adding a new file to `migrations/`, apply it to the live database first:

```bash
npm run db:migrate
```

## Timers, alerts and the Dynamic Island

- Rests and timed (seconds) sets count down in guided mode, with 3-2-1 ticks and a chime at zero.
- **iPhone app:** `ios/App/App/RestTimerPlugin.swift` schedules a local notification and starts a
  Live Activity (Lock Screen + Dynamic Island) from the `LiftTimerWidget` extension target.
- **Website on the Home Screen:** Web Push. When you leave the app mid-timer, `/api/push/schedule`
  stores the alert in a Durable Object (`PushTimer`, `src/push.js`) whose alarm sends the push.
  Needs the `VAPID_PRIVATE_JWK` secret (a P-256 private JWK):
  `npx wrangler secret put VAPID_PRIVATE_JWK`. Locally it comes from `.dev.vars` (not committed).
