# AGENTS.md — RealLocal Hoàn Kiếm

Project guide for AI coding agents working on **RealLocal Hoàn Kiếm** (`real-local1.vercel.app`), a bilingual (EN/VN) community-verified Hanoi street food guide.

## Stack & Commands
- **Frontend:** React 19 + TypeScript (`ES2023`) + Vite 8 + Tailwind CSS v4 + `motion/react` + `maplibre-gl`
- **Backend / Dev Server:** Express (`server.ts`, port `3000`) serving API routes + `dist/`
- **Data:** Firebase Firestore (reviews & live views) + static verified seed in `src/data/scrapedOwnedPlaces.json` (**66 places**, all with real coordinates, Google Maps photos, and bilingual `description`/`descriptionVn` + `history`/`historyVn`)
- **Commands:**
  - `npm run dev` — start Express + Vite server at `http://localhost:3000`
  - `npm run lint` — TypeScript check (`tsc --noEmit`)
  - `npm run build` — production Vite build into `dist/`

## Architecture & Source of Truth
- `src/App.tsx` — root state, Firestore sync, seeding (`INITIAL_PLACES` **plus** all extra entries from `src/data/scrapedOwnedPlaces.json` beyond `INITIAL_PLACES`), view/filter coordination
- `src/components/DirectoryGrid.tsx` — Tripadvisor-style **Map & List Split-View** (default) + **`A–Z`** tab (Swipe and Grid modes were intentionally removed)
- `src/components/TripadvisorOsmMap.tsx` — MapLibre GL JS vector map backed by keyless OpenFreeMap/OpenStreetMap tiles (`Clean` / `3D Street`), optional Mapbox style when `VITE_MAPBOX_ACCESS_TOKEN` is set, rating pill pins, 3D pitch toggle, and floating preview card
- `src/components/PlaceDetailModal.tsx` — place details, bilingual dish description, origin/history & fun facts, food macros, reviews, and Google Maps embed
- `src/utils/i18n.ts` — ALL UI copy must stay bilingual (`en` + `vn`)
- `src/data/scrapedOwnedPlaces.json` — canonical dataset (66 Hoàn Kiếm spots with real coords, `imageUrl`, `images`, `description`, `descriptionVn`, `history`, `historyVn`)
- `scripts/fetch_missing_gmaps_photos.py` — Playwright Chromium script to backfill missing Google Maps photos (`=w800-h500-k-no`)

## Critical Gotchas (Do Not Break)
1. **MapLibre GL Worker URL:** Never let MapLibre auto-resolve `maplibre-gl-worker.mjs`. Always keep `public/maplibre-gl-worker.js` and `maplibregl.setWorkerUrl('/maplibre-gl-worker.js')` in `TripadvisorOsmMap.tsx` so Vite, Express, and Vercel serve it with `application/javascript`.
2. **Extra Places Seeding:** `App.tsx` must keep the loop that seeds `SCRAPED_OWNED_PLACES` beyond `INITIAL_PLACES` AND merges `description`/`descriptionVn`/`history`/`historyVn` from `scrapedMatch`.
3. **Immutable Array Methods:** Target is `ES2023` — prefer `.toSorted()` over `[...arr].sort()` to avoid mutating or unnecessarily copying arrays.
4. **Windows PowerShell:** Do not run bare `python` (Store stub); use `py` for Python scripts and `;` (not `&&`) in PowerShell 5.1.
5. **No Fabricated Data:** Never invent ratings, review counts, coordinates, or photo URLs. Verify place metadata via Google Maps / Firecrawl and mark any unverified info clearly.

## Mandatory Verification Gate (Before Reporting Done)
1. Run `npm run lint` (`tsc --noEmit`) and fix any type errors.
2. Run `npm run build` (`vite build`) and confirm `dist/` compiles cleanly.
3. For UI/map changes, visually check `http://localhost:3000` (desktop `1280×800`, 0 console errors) before committing or pushing.
4. Do not run `git commit` or `git push` unless explicitly requested by the user.
