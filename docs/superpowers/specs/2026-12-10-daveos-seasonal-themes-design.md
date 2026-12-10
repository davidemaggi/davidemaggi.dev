# DaveOS seasonal themes

Bring MonkeyProof's seasonal themes to DaveOS with the same calendar and the same rules, so both sites show the same season on the same day. DaveOS has no logos or emoji to swap: the seasons change only the wallpaper (palette + CSS decorations) and add the birthday confetti.

## Goals

- A `seasonal` wallpaper preference, default for new visitors, that follows the calendar.
- Five resolved-only wallpapers: `spring`, `summer`, `autumn`, `winter`, `xmas`, with the blog's palettes and decorations.
- Birthday (04-28) confetti, once a year.
- Dev preview with `?date=YYYY-MM-DD` and `?season=<id>`; clock easter egg to preview another day.
- Two-way appearance handoff with MonkeyProof (`?theme=&wallpaper=`).

Out of scope: mobile shell (no wallpaper), favicons, OG images, updating the season in a tab left open across a season change.

## Calendar and resolver

New module `src/desktop-shell/utils/seasons.ts`, pure TypeScript, no React or DOM.

- `SEASON_IDS`, `SEASON_RANGES`, `BIRTHDAY` copied 1:1 from MonkeyProof `src/seasons.ts`. Both files carry a "Keep in sync with …" comment pointing at the other repo.
- `mmdd(date)`, `seasonFor(date)`, `periodKey(date)` (a range wrapping New Year keeps the start year: `xmas-2026` on 2027-01-03), `isBirthday(date)`, `isSeason(id)`.
- `resolve({ pref, period, storedPeriod, date, forcedSeason, viewDate, known })` returns `{ pref, wallpaper, season, birthday }`:
  - `pref` becomes `seasonal` if missing, unknown, or `storedPeriod !== period`;
  - when seasonal, `wallpaper = forcedSeason ?? seasonFor(viewDate ?? date)`; otherwise `wallpaper = pref`;
  - `viewDate` is ignored unless seasonal;
  - `season` is the wallpaper if it is a season id, else `null`;
  - `birthday` is computed on the shown date (`viewDate` only when seasonal).
- `parseIsoDate(value)` for `YYYY-MM-DD`, local time.

## Preferences

`src/desktop-shell/utils/persistence.ts`:

- `WallpaperPreset` gains the five season ids (values the shell can render). A new `WallpaperPreference = Exclude<WallpaperPreset, SeasonId> | 'seasonal'` is what is stored.
- `DEFAULT_PREFERENCES.wallpaper = 'seasonal'`.
- `desktop.preferences.v1` gains `period: string`. Stored preferences without `period` count as a new period, so existing visitors see the season once and can pick again (same as the blog's reset on every new period).
- Resolution runs at load (`loadPersistedPreferences`) and the resolved values live in app state next to the preference: the shell class uses the resolved wallpaper, plus `desktop-shell--season-<id>` and `desktop-shell--birthday` when they apply.
- `?date=` and `?season=` are honored only when `import.meta.env.DEV`.
- The clock easter egg date is kept in `sessionStorage` under `desktop.viewDate` (this tab only).

## Wallpapers and decorations

- `src/App.css`: `.desktop-shell--wallpaper-{spring,summer,autumn,winter,xmas}` with the `--wp-base`, `--wp-1..4`, `--wp-stars` values from MonkeyProof `src/styles/seasons.css`. Blog accent/link variables are not ported: the DaveOS UI theme stays as it is.
- `Wallpaper.tsx` renders `<div className="wallpaper__season" />` when the resolved wallpaper is a season, above the blobs and below vignette and grain.
- `src/desktop-shell/styles/seasons.css` (sync comment) ports the decorations (petals, fireflies, leaves, snow, Christmas lights) with selectors `.desktop-shell--season-<id> .wallpaper__season`, off under `prefers-reduced-motion`. No reading/focus rules: DaveOS has no such states.
- Confetti: `src/desktop-shell/utils/confetti.ts`, ported from MonkeyProof `src/scripts/confetti.ts`. Runs on mount when `birthday` is true, once per year (`desktop.birthday` in localStorage), never with reduced motion; always runs in preview (date picked from the clock).
- Settings picker lists `seasonal` first, then the existing presets. Season ids are never offered one by one (same as the blog's `WALLPAPER_CHOICES`). Labels `wallpaper.seasonal` ("Seasonal" / "Stagionale") in `en.ts` / `it.ts`, plus season labels for the "Seasonal" thumbnail/caption.
- The Star Destroyer easter egg is unchanged; like any explicit choice, the period reset brings it back to seasonal at the next season. It stays unlocked in the picker.

## Handoff

Contract: `?theme=dark|light&wallpaper=<preference>`. Shared preference values: `seasonal`, `aurora`, `darkside`, `graphite`, `cobalt`, `ember`, `prism`, `pearl`. DaveOS-only presets (`hyperspace`, `vortex`, `matrix`, `stardestroyer`) are ignored by the blog, which keeps its current preference. Seasons never travel: each site computes them from the date.

DaveOS (`src/desktop-shell/utils/handoff.ts`):

- On boot, before preferences load: validate `theme` / `wallpaper`, store them in `desktop.preferences.v1` with `period` = current period (so the reset doesn't wipe them), then strip them with `history.replaceState`.
- Outgoing: `withAppearance(url, prefs)` adds both params to `monkeyproof.dev` URLs. A delegated `click` listener rewrites any `<a>` to `monkeyproof.dev` at click time; code that opens the blog with `window.open` calls the helper directly.

MonkeyProof:

- `src/scripts/desktop.ts`: the DaveOS link sends `currentPref()` (`seasonal` or the chosen preset) instead of mapping the season to the closest preset. `daveosWallpaper()` and the `daveos` field in `SEASONS` are removed.
- `src/scripts/appearance-boot.js`: the handoff accepts `seasonal` and also writes `mp.period`. This fixes an existing bug: a first-time visitor coming from DaveOS has no `mp.period`, so the period reset overwrote the handed-over wallpaper.

## Clock easter egg

In `Taskbar.tsx`, the menu bar date becomes clickable and opens a hidden `<input type="date">` via `showPicker()` (fallback `focus()`), only while the preference is `seasonal`. Picking a day stores `desktop.viewDate` and re-resolves; picking today or clearing removes it. While a view date is active the clock shows that date. Picking 04-28 fires the confetti in preview mode.

## Rollout

1. MonkeyProof, `fix(appearance): …`: handoff accepts `seasonal` and writes `mp.period`, the DaveOS link sends the preference, `daveos` map removed, tests and sync comments. Safe on its own: DaveOS ignores the params today.
2. DaveOS, `feat(desktop): seasonal wallpapers`, on branch `feat/seasonal-themes`: everything else.

## Testing

- DaveOS: add Vitest and `npm test`. `seasons.test.ts` mirrors the blog's cases (range edges, New Year wrap, period reset, birthday, view date ignored with an explicit preference); `handoff.test.ts` covers validation, period write, and `withAppearance`.
- MonkeyProof: `npm test` gains the first-visit handoff case and `seasonal` acceptance.
- DaveOS `npm run build` and `npm run lint`.
- Manual in dev: `?date=` for each season and 04-28, `?season=xmas`, reduced motion, the round trip blog → DaveOS → blog with `seasonal` and with a preset, Playwright screenshots of the five seasons.
