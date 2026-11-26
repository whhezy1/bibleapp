# Ship Studio Project

This is a **Vite + React + Tailwind CSS web app**. The Ship Studio web preview runs the DEV SERVER automatically.

## Important

- Dependencies: `npm install` (already installed).
- Dev server: `npm run dev` — Vite binds to port `3532` with `--host` and ignores `.shipstudio/` in its watcher, which exposes the server to the preview.
- Production check: `npm run build`.
- Do not reintroduce Flutter/Dart files; the Flutter scaffold was intentionally removed.

## Structure

- `src/App.jsx` — phone shell, five-tab navigation, and overlay routing.
- `src/screens/` — Today, Stories, Bible, Play, Profile and immersive overlays.
- `src/components/ui.jsx` — shared monochrome UI primitives.
- `src/lib/store.jsx` — app-wide persisted state (localStorage `selah_state_v1`).
- `src/lib/data.js` — typed access to the authored JSON datasets.
- `src/data/*.json` — exported content: Bible, stories, heroes, devotions, questions.

## Design rules

- Use only CSS-variable-backed Tailwind colors: `bg-bg`, `text-ink`, `border-line`, `bg-surface`, `bg-soft`, `text-muted`, `bg-ink` + `text-bg`.
- Never add color accents. Inversion is the only emphasis.
- Use `font-sans` for UI and `font-serif` for Scripture/story narrative.
- Keep touch targets at least 44px where practical.
