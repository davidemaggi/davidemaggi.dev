import { useCallback, useEffect, useMemo, useState } from 'react'
import type { DesktopPreferences, SeasonId } from '../../desktop/types'
import { maybeBirthdayConfetti } from '../utils/confetti'
import { devParam, today } from '../utils/persistence'
import { isoDate, isSeason, parseIsoDate, resolveAppearance, seasonFor } from '../utils/seasons'

/** Easter egg: a day picked from the menu bar clock, kept for this tab only. */
const VIEW_DATE_KEY = 'desktop.viewDate'

const readViewDate = () => {
  try {
    return parseIsoDate(window.sessionStorage.getItem(VIEW_DATE_KEY))
  } catch {
    return null
  }
}

const forcedSeason = (): SeasonId | null => {
  const value = devParam('season')
  return isSeason(value) ? value : null
}

/**
 * Resolves what the shell shows from the stored preference: the seasonal wallpaper,
 * the season decorations and the birthday flag. `now` only re-renders it when the day changes.
 */
export function useSeasonalAppearance(preferences: DesktopPreferences, now: Date) {
  const [viewDate, setViewDateState] = useState<Date | null>(readViewDate)
  const day = isoDate(now)

  const appearance = useMemo(() => {
    const date = today()
    // The period reset already ran at load: inside a session only the date moves.
    return resolveAppearance({
      pref: preferences.wallpaper,
      period: 'session',
      storedPeriod: 'session',
      date,
      forcedSeason: forcedSeason(),
      viewDate,
    })
    // `day` re-resolves at midnight.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferences.wallpaper, viewDate, day])

  /** The season "Seasonal" stands for right now (Settings swatch). */
  const seasonalWallpaper = useMemo<SeasonId>(
    () => forcedSeason() ?? seasonFor(viewDate ?? today()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewDate, day],
  )

  /** Stores (or clears) the picked day; today or empty clears it. */
  const setViewDate = useCallback((value: string | null) => {
    const picked = parseIsoDate(value)
    const next = picked && isoDate(picked) !== isoDate(today()) ? picked : null
    try {
      if (next) window.sessionStorage.setItem(VIEW_DATE_KEY, isoDate(next))
      else window.sessionStorage.removeItem(VIEW_DATE_KEY)
    } catch {
      /* storage unavailable: the preview lives for this render only */
    }
    setViewDateState(next)
    if (next) maybeBirthdayConfetti({ preview: true, birthday: isoDate(next).endsWith('-04-28') })
  }, [])

  // The real birthday: once a year, on load or when the day turns.
  useEffect(() => {
    if (appearance.birthday && !viewDate) maybeBirthdayConfetti({ preview: false, birthday: true })
  }, [appearance.birthday, viewDate])

  const isSeasonal = preferences.wallpaper === 'seasonal'

  return {
    appearance,
    seasonalWallpaper,
    viewDate: isSeasonal ? viewDate : null,
    canPickDate: isSeasonal,
    setViewDate,
  }
}
