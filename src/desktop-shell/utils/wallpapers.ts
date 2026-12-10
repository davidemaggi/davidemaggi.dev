import type { BaseWallpaper } from '../../desktop/types'

/** Wallpapers the visitor can pick by hand (Settings order). */
export const BASE_WALLPAPERS: readonly BaseWallpaper[] = [
  'darkside',
  'aurora',
  'graphite',
  'cobalt',
  'ember',
  'prism',
  'pearl',
  'hyperspace',
  'vortex',
  'matrix',
  'stardestroyer',
] as const

/** Presets that also exist on MonkeyProof: the only ones that travel in the appearance handoff. */
export const SHARED_WALLPAPERS: readonly BaseWallpaper[] = [
  'aurora',
  'darkside',
  'graphite',
  'cobalt',
  'ember',
  'prism',
  'pearl',
] as const

export const isBaseWallpaper = (value: unknown): value is BaseWallpaper =>
  BASE_WALLPAPERS.includes(value as BaseWallpaper)
