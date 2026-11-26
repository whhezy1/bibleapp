# Selah — Bible, Stories & Study

**Name:** Selah — Bible, Stories & Study

**Platforms:** Installable PWA plus native Android and iOS apps built from one Vite + React + Tailwind codebase with Capacitor. The app is designed for personal installation on your own devices; there is no store submission.

**Purpose:** A high-contrast, distraction-free Bible companion for daily reading, narrative storytelling, memorization, and Scripture mastery games. It works offline by default and can optionally sync progress through Supabase.

**Visual system:** Two themes only — Orange (`#FFF8F0` / `#3B1E0B`) and Black & Orange (`#000000` / `#FFF4E8`). Both use orange (`#F97316`) for active controls, progress, highlights, and selected states. Paper white and plain monochrome dark themes have been removed. Hairline borders, serif Scripture, geometric sans UI. On desktop the app sits inside an iPhone 16-style frame (393×852); on mobile it is full-bleed with a `100dvh` app shell and safe-area padding.

**Screens:** Today, Stories, Bible, Play, Profile, plus immersive story reader, chapter reader, full-text verse search, quiz campaign, arcade games, memory flashcards, and bottom-sheet tools.

**Study tools:** Joined inline verses with per-verse bookmark, highlight, label, note, and share actions; bookmark collections; full-text search with recent searches; cross-references and original-language word notes in Scholar mode; spaced-repetition memory cards; tagged/pinnable notes with Markdown export; streak calendar, daily-goal ring, and reading history.

**Native extras:** Portrait-only layout, theme-aware status bar, native share sheet, light haptics on verse actions, daily verse reminders via local notifications, hardware back handling on Android (close overlays first, then exit), and native document export for note backups. A black/white/orange `BrandMark` sits beside the `SELAH` wordmark in the top-right header, and a matching startup splash appears on web and native before Today loads.

**Platform extras:** Installable PWA with an offline service worker, read-aloud via the Web Speech API, seasonal reading-plan calendar, and desktop keyboard shortcuts (`/` search, `T` theme, `B` bookmark, `N` note, `←/→` chapters, `?` help).

**Data:** Public-domain KJV Scripture, original narrative retellings, 1,500-question campaign bank, and 24 collectible hero cards. State is stored locally by default (`localStorage` on web, Capacitor Preferences mirrored on native) and can be backed up or restored as JSON. Cloud sync is opt-in only.

## Local development

Use `npm.cmd` on Windows; PowerShell execution policy blocks the `npm.ps1` shim.

```powershell
npm.cmd install
npm.cmd run dev
```

The dev server runs with `--host` on port `3532` for the Ship Studio preview. Vite watches are configured to ignore `.shipstudio/` so preview artifacts don't trigger reloads.

Useful scripts:

```powershell
npm.cmd run build          # production web bundle in dist/
npx.cmd cap sync           # copy dist/ into android/ and ios/
npm.cmd run assets         # regenerate native + PWA icons and splash screens
npm.cmd run mobile:android # build web + sync Android
npm.cmd run mobile:ios     # build web + sync iOS
```

Native app id / bundle id: `com.selah.bible`.

## Optional Supabase sync

Sync is disabled until both environment variables are present. Without them the app remains fully local-only.

1. Create a free Supabase project.
2. In **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql). It creates `public.selah_state` with RLS policies scoped to the signed-in user.
3. Enable anonymous sign-ins in **Authentication → Providers → Anonymous**.
4. Copy `.env.example` to `.env.local` and fill in **Project URL** and **anon public key**.
5. Rebuild and sync so the keys are baked into the app bundle:

   ```powershell
   npm.cmd run build
   npx.cmd cap sync
   ```

6. In Profile → **Your Data**, turn on **Cloud sync**.

For GitHub builds, add the same values as repository secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The workflow passes them to `npm run build`.

Sync behaviour: anonymous auth, one row per user, last-write-wins using `updatedAt`, two-second debounce, retry on the next `online` event or **Sync now**. Remote state is normalized before it is applied.

## Android build

Two options:

- **Local:** Open `android/` in Android Studio (JDK 21), then run the `app` configuration on a device or emulator. Use **Build → Generate Signed Bundle / APK** for a shareable APK if desired.
- **GitHub Actions:** Push the repo, open **Actions → Build mobile apps → Run workflow**, then download the `selah-android-apk` artifact. It contains an unsigned/debug `app-debug.apk` that can be installed directly with `adb install` or by opening it on the device.

Android is configured portrait-only with a light theme-aware status bar and `adjustResize` for the keyboard.

## iOS build (free Apple path)

iOS cannot be compiled on Windows. The GitHub Actions macOS job builds an unsigned IPA:

1. Push the repo and run **Actions → Build mobile apps → Run workflow**.
2. Download the `selah-ios-unsigned-ipa` artifact and unzip it to get `selah-ios-unsigned.ipa`.
3. Install AltServer on a Mac or Windows computer and install AltStore onto the iPhone using the same Apple ID.
4. In AltStore, open the IPA from **My Apps → +** and sign it with your free Apple ID.
5. Launch Selah from the home screen.

A free Apple ID signing certificate lasts seven days, so refresh Selah in AltStore at least weekly (AltServer can do this over Wi-Fi when the computer is on the same network). A paid Developer membership would remove the seven-day limit but is not required.

iOS is configured portrait-only, hides view-controller-based status bar coloring so the Capacitor status-bar plugin can theme it, and uses the generated app icon and splash screen.

## Assets

`assets/icon-source.svg` is the single source for the app icon. `npm.cmd run assets` regenerates:

- `assets/icon.png` and `assets/splash.png`
- Android mipmaps and adaptive icons
- iOS AppIcon and splash images
- PWA icons in `icons/` and `public/manifest.webmanifest`

`@capacitor/assets` rewrites the PWA manifest, deletes `public/icon.svg`, and writes PWA icons to the project-root `icons/` folder. `scripts/fix-manifest.mjs` copies those into `public/icons/` and restores the correct `/icons/*.webp` links so Vite includes them in `dist/`. Keep that script in the asset pipeline.
