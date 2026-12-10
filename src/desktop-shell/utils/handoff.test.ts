import { describe, expect, it } from 'vitest'
import { isBlogUrl, readHandoff, stripHandoff, withAppearance } from './handoff'

describe('readHandoff', () => {
  it('reads a valid theme and wallpaper preference', () => {
    expect(readHandoff('?theme=light&wallpaper=seasonal')).toEqual({ theme: 'light', wallpaper: 'seasonal' })
    expect(readHandoff('?wallpaper=ember')).toEqual({ wallpaper: 'ember' })
  })

  it('ignores unknown values and season ids', () => {
    expect(readHandoff('?theme=sepia&wallpaper=nope')).toEqual({})
    expect(readHandoff('?wallpaper=winter')).toEqual({})
  })

  it('accepts DaveOS-only presets (someone may link them by hand)', () => {
    expect(readHandoff('?wallpaper=matrix')).toEqual({ wallpaper: 'matrix' })
  })
})

describe('stripHandoff', () => {
  it('removes only the handoff params', () => {
    expect(stripHandoff('/x', '?theme=dark&wallpaper=aurora&app=blog', '#top')).toBe('/x?app=blog#top')
    expect(stripHandoff('/', '?theme=dark', '')).toBe('/')
  })
})

describe('withAppearance', () => {
  it('adds the theme and a shared preference to blog URLs', () => {
    expect(withAppearance('https://monkeyproof.dev/posts/x/', { theme: 'light', wallpaper: 'seasonal' })).toBe(
      'https://monkeyproof.dev/posts/x/?theme=light&wallpaper=seasonal',
    )
  })

  it('sends only the theme for DaveOS-only presets', () => {
    expect(withAppearance('https://monkeyproof.dev/', { theme: 'dark', wallpaper: 'matrix' })).toBe(
      'https://monkeyproof.dev/?theme=dark',
    )
  })

  it('leaves other sites and the RSS feed alone', () => {
    expect(withAppearance('https://github.com/x', { theme: 'dark', wallpaper: 'aurora' })).toBe('https://github.com/x')
    expect(withAppearance('https://monkeyproof.dev/rss.xml', { theme: 'dark', wallpaper: 'aurora' })).toBe(
      'https://monkeyproof.dev/rss.xml',
    )
  })

  it('recognises blog URLs', () => {
    expect(isBlogUrl('https://monkeyproof.dev/about/')).toBe(true)
    expect(isBlogUrl('https://www.monkeyproof.dev/')).toBe(true)
    expect(isBlogUrl('https://evil.dev/?monkeyproof.dev')).toBe(false)
    expect(isBlogUrl('not a url')).toBe(false)
  })
})
