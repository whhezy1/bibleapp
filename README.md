# Selah — Bible, Stories & Study

A standalone Vite + React + Tailwind CSS web app, packaged as an installable PWA and as native Android/iOS apps with Capacitor. It is designed to feel like a native mobile app and works fully offline by default.

## Run locally

```bash
npm install
npm run dev
```

On Windows, use `npm.cmd` instead of `npm` in PowerShell.

`npm run dev` starts Vite with `--host` on port `3532`, which is required for the Ship Studio preview. The Vite watcher ignores `.shipstudio/`.

## Features

- Two themes — Orange and Black & Orange — with a persisted instant toggle.
- 430px mobile shell on desktop, full-bleed on phones and native devices.
- Five tabs: Today, Stories, Bible, Play, Profile.
- All 66 books and 1,189 chapters, 43 rich narrative stories, and 24 Hall of Faith cards.
- 150-level quiz campaign with 1,500 unique questions, lifelines, boss levels, and a mistake deck.
- Four arcade games: Who Said It?, Scripture Scramble, Timeline Sorter, and 5-Letter Bible Wordle.
- Joined inline verses with bookmark, highlight, label, note, and native/web share actions.
- Full-text verse search, Scholar mode notes, memory flashcards, and tagged Markdown note export.
- Local-only progress with JSON backup/restore; optional opt-in Supabase sync.
- Native daily reminders, haptics, status bar theming, and Android back-button handling.
- Black/white/orange brand mark in the header and a branded startup splash on web and native.

## Mobile builds

```bash
npm run build
npx cap sync
```

Open `android/` in Android Studio for a local APK, or run the **Build mobile apps** GitHub Actions workflow to download an Android debug APK and an unsigned iOS IPA for AltStore. See [APP.md](APP.md) for Supabase setup, signing details, and the AltStore workflow.

## Content

Scripture text is public-domain KJV. Local state is stored in `localStorage` on web and mirrored through Capacitor Preferences on native under `selah_state_v1`. Cloud sync, when enabled, uses Supabase anonymous auth with row-level security.
