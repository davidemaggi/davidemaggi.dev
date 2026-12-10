/*
 * Seasonal themes calendar and resolver, shared in spirit with MonkeyProof.
 * Keep SEASON_RANGES and BIRTHDAY in sync with MonkeyProof src/seasons.ts, and
 * resolveAppearance with resolve() in MonkeyProof src/scripts/appearance-boot.js.
 * Pure functions: no React, no DOM.
 */
import type { SeasonId, WallpaperPreference, WallpaperPreset } from '../../desktop/types'
import { isBaseWallpaper } from './wallpapers'

export const SEASON_IDS: readonly SeasonId[] = ['spring', 'summer', 'autumn', 'xmas', 'winter'] as const

/** Inclusive "MM-DD" ranges. A range with from > to wraps across New Year. */
export const SEASON_RANGES: readonly { id: SeasonId; from: string; to: string }[] = [
  { id: 'winter', from: '01-07', to: '03-19' },
  { id: 'spring', from: '03-20', to: '06-20' },
  { id: 'summer', from: '06-21', to: '09-22' },
  { id: 'autumn', from: '09-23', to: '12-20' },
  { id: 'xmas', from: '12-21', to: '01-06' },
]

export const BIRTHDAY = '04-28'

const pad = (n: number) => String(n).padStart(2, '0')

export const mmdd = (date: Date) => `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

const inRange = (md: string, range: { from: string; to: string }) =>
  range.from <= range.to ? md >= range.from && md <= range.to : md >= range.from || md <= range.to

const rangeFor = (date: Date) => {
  const md = mmdd(date)
  return SEASON_RANGES.find((range) => inRange(md, range)) ?? SEASON_RANGES[0]
}

export const seasonFor = (date: Date): SeasonId => rangeFor(date).id

/** "<season>-<year it started>": the Christmas period that began in December keeps that year in January. */
export const periodKey = (date: Date) => {
  const range = rangeFor(date)
  let year = date.getFullYear()
  if (range.from > range.to && mmdd(date) <= range.to) year -= 1
  return `${range.id}-${year}`
}

export const isBirthday = (date: Date) => mmdd(date) === BIRTHDAY

export const isSeason = (value: unknown): value is SeasonId => SEASON_IDS.includes(value as SeasonId)

export const isoDate = (date: Date) => `${date.getFullYear()}-${mmdd(date)}`

/** "YYYY-MM-DD" in local time, or null. */
export const parseIsoDate = (value: string | null | undefined) => {
  const match = value ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null
}

export type ResolveInput = {
  /** Stored preference (anything: it is validated here). */
  pref: unknown
  /** Current period key. */
  period: string
  /** Period the preference was saved in. */
  storedPeriod: string | null | undefined
  date: Date
  /** Dev override (?season=). */
  forcedSeason: SeasonId | null
  /** Day picked from the menu bar clock (easter egg), honored only while seasonal. */
  viewDate: Date | null
}

export type ResolvedAppearance = {
  pref: WallpaperPreference
  wallpaper: WallpaperPreset
  season: SeasonId | null
  birthday: boolean
}

/** A new period, no preference or an unknown one means "seasonal". */
export const resolveAppearance = ({
  pref,
  period,
  storedPeriod,
  date,
  forcedSeason,
  viewDate,
}: ResolveInput): ResolvedAppearance => {
  const known = pref === 'seasonal' || isBaseWallpaper(pref)
  const nextPref: WallpaperPreference = storedPeriod !== period || !known ? 'seasonal' : (pref as WallpaperPreference)
  const seasonal = nextPref === 'seasonal'
  const shown = seasonal && viewDate ? viewDate : date
  const wallpaper: WallpaperPreset = seasonal ? (forcedSeason ?? seasonFor(shown)) : (nextPref as WallpaperPreset)
  return {
    pref: nextPref,
    wallpaper,
    season: isSeason(wallpaper) ? wallpaper : null,
    birthday: isBirthday(shown),
  }
}
