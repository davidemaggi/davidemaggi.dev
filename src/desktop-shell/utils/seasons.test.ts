import { describe, expect, it } from 'vitest'
import { isBirthday, isoDate, parseIsoDate, periodKey, resolveAppearance, seasonFor } from './seasons'

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day)

const base = {
  period: 'summer-2027',
  storedPeriod: 'summer-2027',
  date: d(2027, 7, 1),
  forcedSeason: null,
  viewDate: null,
}

describe('seasonFor', () => {
  it.each([
    [d(2027, 3, 19), 'winter'],
    [d(2027, 3, 20), 'spring'],
    [d(2027, 6, 20), 'spring'],
    [d(2027, 6, 21), 'summer'],
    [d(2027, 9, 22), 'summer'],
    [d(2027, 9, 23), 'autumn'],
    [d(2027, 12, 20), 'autumn'],
    [d(2027, 12, 21), 'xmas'],
    [d(2027, 12, 31), 'xmas'],
    [d(2028, 1, 1), 'xmas'],
    [d(2028, 1, 6), 'xmas'],
    [d(2028, 1, 7), 'winter'],
    [d(2027, 4, 28), 'spring'],
  ])('%s → %s', (date, expected) => {
    expect(seasonFor(date)).toBe(expected)
  })
})

describe('periodKey', () => {
  it('keeps the Christmas period in the year it started', () => {
    expect(periodKey(d(2026, 12, 31))).toBe('xmas-2026')
    expect(periodKey(d(2027, 1, 3))).toBe('xmas-2026')
    expect(periodKey(d(2027, 1, 7))).toBe('winter-2027')
    expect(periodKey(d(2027, 7, 1))).toBe('summer-2027')
  })
})

describe('isBirthday', () => {
  it('is true only on 28/04', () => {
    expect(isBirthday(d(2027, 4, 28))).toBe(true)
    expect(isBirthday(d(2027, 4, 27))).toBe(false)
    expect(isBirthday(d(2027, 4, 29))).toBe(false)
  })
})

describe('iso dates', () => {
  it('round-trips local dates', () => {
    expect(isoDate(d(2027, 4, 8))).toBe('2027-04-08')
    expect(parseIsoDate('2027-04-08')?.getTime()).toBe(d(2027, 4, 8).getTime())
    expect(parseIsoDate('08/04/2027')).toBeNull()
    expect(parseIsoDate(null)).toBeNull()
  })
})

describe('resolveAppearance', () => {
  it('switches to seasonal on the first visit in a new period', () => {
    const r = resolveAppearance({ ...base, pref: 'cobalt', storedPeriod: 'spring-2027', date: d(2027, 6, 21) })
    expect(r).toEqual({ pref: 'seasonal', wallpaper: 'summer', season: 'summer', birthday: false })
  })

  it('keeps a manual pick inside the same period', () => {
    const r = resolveAppearance({ ...base, pref: 'cobalt' })
    expect(r).toEqual({ pref: 'cobalt', wallpaper: 'cobalt', season: null, birthday: false })
  })

  it('treats a missing stored period as a new period', () => {
    const r = resolveAppearance({ ...base, pref: 'matrix', storedPeriod: null })
    expect(r.pref).toBe('seasonal')
  })

  it('falls back to seasonal for an unknown preference', () => {
    const r = resolveAppearance({ ...base, pref: 'nope' })
    expect(r.pref).toBe('seasonal')
    expect(r.wallpaper).toBe('summer')
  })

  it('never keeps a season id as a manual pick', () => {
    const r = resolveAppearance({ ...base, pref: 'winter' })
    expect(r.pref).toBe('seasonal')
    expect(r.wallpaper).toBe('summer')
  })

  it('gives a new visitor seasonal', () => {
    const r = resolveAppearance({ ...base, pref: null, storedPeriod: null })
    expect(r.pref).toBe('seasonal')
  })

  it('lets the clock date drive the seasonal theme', () => {
    const r = resolveAppearance({ ...base, pref: 'seasonal', viewDate: d(2027, 12, 25) })
    expect(r.wallpaper).toBe('xmas')
  })

  it('ignores the clock date for a manual pick', () => {
    const r = resolveAppearance({ ...base, pref: 'aurora', viewDate: d(2027, 4, 28) })
    expect(r.wallpaper).toBe('aurora')
    expect(r.birthday).toBe(false)
  })

  it('lets a forced season (dev) win over the date', () => {
    const r = resolveAppearance({ ...base, pref: 'seasonal', forcedSeason: 'autumn' })
    expect(r.wallpaper).toBe('autumn')
    expect(r.season).toBe('autumn')
  })

  it('flags the birthday on 28/04, also from the clock date', () => {
    expect(resolveAppearance({ ...base, pref: 'aurora', date: d(2027, 4, 28), period: 'spring-2027', storedPeriod: 'spring-2027' }).birthday).toBe(true)
    expect(resolveAppearance({ ...base, pref: 'seasonal', viewDate: d(2027, 4, 28) }).birthday).toBe(true)
  })
})
