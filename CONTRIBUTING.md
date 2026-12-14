# Contributing to Downforce

Thanks for your interest in Downforce, an open-source Formula 1 fantasy
Android app for the 2027 season.

## Before you start

- Open an issue first for anything larger than a small fix, so we can agree on
  the approach before you write code.
- Only confirmed 2027 data belongs in the app. Drivers, tracks, dates and
  session times that are not officially confirmed stay marked **TBD** — never
  invent a session time, lap count or result.
- Do not commit secrets. Supabase values go in a local `.env` (see
  `.env.example`) or in GitHub Actions secrets, never in the repository.

## Development setup

```bash
npm install
npm run dev        # web preview at http://localhost:5173
npm run typecheck  # tsc --noEmit
npm test           # vitest
npm run lint       # eslint
npm run build      # production web build -> dist/
npx cap sync android
```

The Android project lives in `android/` (package `com.downforce.fantasy`).
Open it with `npx cap open android` if you have Android Studio, or let the
GitHub Actions workflow build the APK: every push to `main` publishes a
Release with the APK attached.

## Pull requests

- Keep each pull request focused on one change.
- Make sure `npm run typecheck`, `npm test` and `npm run lint` pass.
- Describe what changed and how you verified it. Screenshots help for UI
  changes.
- Match the existing code style; the project uses TypeScript, React 19,
  Tailwind CSS v4 and Capacitor.

## Reporting bugs

Use the bug report issue template and include your Android version, the app
version (Profile screen or the Release tag), and steps to reproduce.
