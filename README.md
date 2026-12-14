# Downforce F1 Fantasy — 2027 Android App

**An open-source Formula 1 fantasy and prediction league app for Android,
built from scratch for the 2027 season.**

![Build](https://github.com/mohamdy74/downforce-f1-fantasy-app/actions/workflows/build-apk.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)
![Platform: Android](https://img.shields.io/badge/Platform-Android-green.svg)

Downforce lets a group of friends predict each race weekend — pole position,
the Top 10 finishing order, fastest lap and a DNF pick — and compete in
standings and head-to-head matchups across the season. It is a native-feeling
Android app built with React, TypeScript and Capacitor, with Supabase for
auth and data.

> **Status:** pre-season development. The app is actively maintained ahead of
> the 2027 season opener (Bahrain, 14 March 2027). Server-side predictions,
> scoring and league invites are being wired up; anything not yet confirmed
> by official sources is shown as **TBD** rather than invented.

## Download

Every push to `main` builds an APK with GitHub Actions and publishes it as a
[GitHub Release](https://github.com/mohamdy74/downforce-f1-fantasy-app/releases/latest).
Download the latest `Downforce-2027-*.apk` and install it over any previous
build — the app also checks for updates itself (at most once a day) and offers
the download in-app.

## Features

- **Paddock** — season hub with the next race, countdown and your weekend
  checklist.
- **Predict** — pole position, Top 10 with drag/button reordering and
  team-filter chips, fastest lap and DNF pick, plus sprint Top 8 on sprint
  weekends. Repeat last weekend's picks in one tap.
- **Standings** — league table with per-player colours and display names.
- **1v1** — head-to-head comparison between two players.
- **Weekend** — every 2027 round with its track outline and sectors, session
  dates, and local reminder bells that schedule only once official session
  times are published.
- **Profile** — Google sign-in (system browser + deep link), editable display
  name, points, invite code and update checks.
- **Rules** — the full scoring and lock rules in-app.
- **Light and dark themes**, tuned for contrast and comfortable reading.

## Scoring at a glance

- Top 10: exact position +3, one off +2, two off +1, further off negative.
- Pole +3 · Fastest lap +3 · DNF +1.
- Perfect Top 10 +10; a perfect weekend +15 (instead of +10, never stacked).
- No Top 10 submission −15.
- Sprint: +1 per exact Top 8 place, sprint pole +1.

Full rules: [`docs/SCORING.md`](docs/SCORING.md).

## 2027 data policy

Only confirmed 2027 drivers, teams, tracks and dates are shown as fact.
Unconfirmed items — official session start times, per-race lap counts under
the 2027 distance rules, standings before the season starts — stay **TBD**
until the FIA or Formula 1 publishes them. Research notes and sources live in
[`research/`](research/).

## Tech stack

- **App:** React 19, TypeScript, Vite, Tailwind CSS v4, Capacitor 7 (Android)
- **Backend:** Supabase (Postgres, Row Level Security, Google Auth)
- **CI/CD:** GitHub Actions builds and releases a versioned APK on every push
- **Tests:** Vitest, ESLint, TypeScript strict checks

## Development

```bash
npm install
npm run dev        # web preview at http://localhost:5173
npm run typecheck  # tsc --noEmit
npm test           # vitest
npm run lint       # eslint
npm run build      # production web build -> dist/
npx cap sync android
```

Copy `.env.example` to `.env` and fill in your own Supabase URL and anon key
to enable auth locally; without them the app runs in signed-out mode. Never
commit real credentials. Backend setup is documented in
[`docs/SUPABASE.md`](docs/SUPABASE.md).

## Contributing

Issues and pull requests are welcome — see
[`CONTRIBUTING.md`](CONTRIBUTING.md). For security reports, see
[`SECURITY.md`](SECURITY.md).

## License

[MIT](LICENSE) © 2026 mohamdy74

---

Downforce is an unofficial fan project. It is not affiliated with, endorsed
by, or connected to Formula 1, the FIA, or any team or driver.
