# Piano coach

A piano learning web app for adult beginners: 30 minutes a day for 12 weeks.

## Features

- **Today:** one guided session. Steps open one under another, each with its own countdown, and a pinned footer holds the controls
- **Honest practice clock:** time counts only while you actually play
- **12-week plan**, **Songs**, **Hands** (including a no-keyboard routine), **Chords**, **Theory** with step-by-step note reading, **Keyboard** and metronome
- **Hand and finger labels** (R1–R5, L1–L5) on every key
- **Listen mode:** hears your real keyboard through the microphone
- **Accounts:** log in with Auth0 to save progress in Postgres (Neon) and use it on any device

## Structure

- `public/index.html`: the whole front end, in one file
- `server.js`: Express server that serves the page and the progress API

## API

- `GET /api/config`: public Auth0 settings for the browser
- `GET /api/progress`: the logged-in user's progress (needs a Bearer token)
- `PUT /api/progress`: saves the logged-in user's progress (needs a Bearer token)
- `GET /healthz`: health check

## Environment variables

| Name | What it is |
| --- | --- |
| `DATABASE_URL` | Neon Postgres connection string |
| `AUTH0_DOMAIN` | Auth0 tenant domain, for example `your-tenant.eu.auth0.com` |
| `AUTH0_CLIENT_ID` | Client ID of the Auth0 Single Page Application |
| `AUTH0_AUDIENCE` | Identifier of the Auth0 API, for example `https://piano-coach-api` |

Without the Auth0 variables the app still works and saves progress on the device only.

## Run locally

```bash
npm install
DATABASE_URL=... npm start
```
