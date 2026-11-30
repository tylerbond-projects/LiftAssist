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

All data is saved in your browser (localStorage). Use Export on the Profile screen to back it up.

## Project layout

```
public/          the site that gets deployed
  index.html
  css/styles.css
  js/            exercises, storage, progression, generator, records, body map, app
wrangler.jsonc   Cloudflare Worker config (serves public/ as static assets)
```

## Run locally

Open `public/index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8770 -d public
```

## Deploy

Hosted on Cloudflare Workers as `liftassist`. Pushes to `main` deploy automatically through Cloudflare Workers Builds. To deploy by hand:

```bash
npx wrangler deploy
```
