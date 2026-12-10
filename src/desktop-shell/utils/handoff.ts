/*
 * Appearance handoff with MonkeyProof (monkeyproof.dev): ?theme=dark|light&wallpaper=<preference>.
 * The wallpaper is the preference ("seasonal" or a preset), never a season: each site
 * resolves the season from the same calendar. Mirrors takeHandoff() in MonkeyProof
 * src/scripts/appearance-boot.js.
 */
import type { DesktopPreferences, ThemeMode, WallpaperPreference } from '../../desktop/types'
import { periodKey } from './seasons'
import { isBaseWallpaper, SHARED_WALLPAPERS } from './wallpapers'
import { PREFERENCES_STATE_KEY, today } from './persistence'

const BLOG_HOSTS = ['monkeyproof.dev', 'www.monkeyproof.dev']

type Handoff = { theme?: ThemeMode; wallpaper?: WallpaperPreference }

export const readHandoff = (search: string): Handoff => {
  const params = new URLSearchParams(search)
  const result: Handoff = {}
  const theme = params.get('theme')
  if (theme === 'dark' || theme === 'light') result.theme = theme
  const wallpaper = params.get('wallpaper')
  if (wallpaper === 'seasonal' || isBaseWallpaper(wallpaper)) result.wallpaper = wallpaper
  return result
}

export const stripHandoff = (pathname: string, search: string, hash: string) => {
  const params = new URLSearchParams(search)
  params.delete('theme')
  params.delete('wallpaper')
  const query = params.toString()
  return `${pathname}${query ? `?${query}` : ''}${hash}`
}

/**
 * Called once before the preferences load: stores what MonkeyProof handed over, with the
 * current period so the period reset doesn't wipe it, then cleans the address bar.
 */
export const applyIncomingHandoff = () => {
  if (typeof window === 'undefined') return
  const { search, pathname, hash } = window.location
  const handed = readHandoff(search)
  if (!handed.theme && !handed.wallpaper) return

  let stored: Partial<DesktopPreferences> = {}
  try {
    stored = JSON.parse(window.localStorage.getItem(PREFERENCES_STATE_KEY) ?? '{}') ?? {}
  } catch {
    stored = {}
  }
  const next: Partial<DesktopPreferences> = { ...stored, ...handed }
  if (handed.wallpaper) next.period = periodKey(today())
  try {
    window.localStorage.setItem(PREFERENCES_STATE_KEY, JSON.stringify(next))
  } catch {
    /* storage unavailable: the handoff lives for this page only */
  }
  window.history.replaceState(window.history.state, '', stripHandoff(pathname, search, hash))
}

export const isBlogUrl = (href: string) => {
  try {
    return BLOG_HOSTS.includes(new URL(href).hostname)
  } catch {
    return false
  }
}

/** Adds the current look to a MonkeyProof page URL; any other URL (and the feed) is returned as is. */
export const withAppearance = (href: string, prefs: Pick<DesktopPreferences, 'theme' | 'wallpaper'>) => {
  if (!isBlogUrl(href)) return href
  const url = new URL(href)
  if (url.pathname.endsWith('.xml')) return href
  url.searchParams.set('theme', prefs.theme)
  if (prefs.wallpaper === 'seasonal' || SHARED_WALLPAPERS.includes(prefs.wallpaper)) {
    url.searchParams.set('wallpaper', prefs.wallpaper)
  }
  return url.toString()
}

/**
 * Rewrites every link to MonkeyProof at click time (mouse, keyboard, middle click),
 * so no component has to know about the handoff. Returns the cleanup.
 */
export const installOutgoingHandoff = (getPrefs: () => Pick<DesktopPreferences, 'theme' | 'wallpaper'>) => {
  const onActivate = (event: Event) => {
    const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
    if (!anchor || !isBlogUrl(anchor.href)) return
    anchor.href = withAppearance(anchor.href, getPrefs())
  }
  document.addEventListener('click', onActivate, true)
  document.addEventListener('auxclick', onActivate, true)
  return () => {
    document.removeEventListener('click', onActivate, true)
    document.removeEventListener('auxclick', onActivate, true)
  }
}
