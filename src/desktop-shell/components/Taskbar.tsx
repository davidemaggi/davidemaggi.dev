import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { DESKTOP_PLUGINS } from '../../desktop/plugins'
import type { AppId, DesktopPreferences, Locale } from '../../desktop/types'
import { formatDesktopDateTime } from '../../desktop/utils/dateTimeFormat'
import { resolveAssetPath } from '../../desktop/utils/assetPath'
import { isoDate } from '../utils/seasons'
import { isBareIcon, renderAppIcon, resolveAppIcon } from '../utils/icons'
import { CommandPalette } from './CommandPalette'
import { DaveOsLogo } from './DaveOsLogo'

type TaskbarWindowItem = {
  id: AppId
  isOpen: boolean
  isMinimized: boolean
  zIndex: number
}

type TaskbarProps = {
  locale: Locale
  now: Date
  t: (key: string, vars?: Record<string, string>) => string
  preferences: DesktopPreferences
  windows: TaskbarWindowItem[]
  onLaunchFromAppleMenu: (id: AppId, query?: string) => void
  onTaskbarAppClick: (id: AppId, isOpen: boolean, isMinimized: boolean) => void
  onPowerAction: (action: 'sleep' | 'restart' | 'shutdown') => void
  isSpotlightOpen: boolean
  onSpotlightOpenChange: (isOpen: boolean) => void
  /** Day picked from the clock (seasonal preview), or null for today. */
  viewDate: Date | null
  /** The clock opens the date picker only while the wallpaper follows the seasons. */
  canPickDate: boolean
  onViewDateChange: (value: string | null) => void
}

type AboutTab = 'overview' | 'displays' | 'storage'

type WifiNetwork = {
  id: 'tardis' | 'dalek' | 'starDestroyer' | 'alderaan'
  ssid: string
  signal: 0 | 2 | 3 | 4
  outOfRange?: boolean
}

export const Taskbar = memo(function Taskbar({
  locale,
  now,
  t,
  preferences,
  windows,
  onLaunchFromAppleMenu,
  onTaskbarAppClick,
  onPowerAction,
  isSpotlightOpen,
  onSpotlightOpenChange,
  viewDate,
  canPickDate,
  onViewDateChange,
}: TaskbarProps) {
  const dockAreaRef = useRef<HTMLDivElement | null>(null)
  const datePickerRef = useRef<HTMLInputElement | null>(null)
  const appleMenuRef = useRef<HTMLDivElement | null>(null)
  const aboutPanelRef = useRef<HTMLDivElement | null>(null)
  const wifiMenuRef = useRef<HTMLDivElement | null>(null)
  const dockAppButtonRefs = useRef<Array<HTMLButtonElement | null>>([])
  const [isDockVisible, setIsDockVisible] = useState(true)
  const dockFrameRef = useRef(0)
  const [isAppleMenuOpen, setIsAppleMenuOpen] = useState(false)
  const [isSystemAboutOpen, setIsSystemAboutOpen] = useState(false)
  const [isWifiMenuOpen, setIsWifiMenuOpen] = useState(false)
  const [bouncingAppId, setBouncingAppId] = useState<AppId | null>(null)
  const [aboutTab, setAboutTab] = useState<AboutTab>('overview')
  const [wifiError, setWifiError] = useState<string | null>(null)
  const [connectedNetworkId, setConnectedNetworkId] = useState<WifiNetwork['id']>('tardis')

  const wifiNetworks: WifiNetwork[] = [
    { id: 'tardis', ssid: 'Tardis WIFI', signal: 4 },
    { id: 'dalek', ssid: 'Dalek Station', signal: 3 },
    { id: 'starDestroyer', ssid: 'Star Destroyer Network', signal: 2 },
    { id: 'alderaan', ssid: 'Royal Palace of Alderaan', signal: 0, outOfRange: true },
  ]

  const windowsById = useMemo(
    () => Object.fromEntries(windows.map((windowItem) => [windowItem.id, windowItem])),
    [windows],
  )
  // System apps (Privacy) aren't pinned: like a running app on macOS, they sit in the dock while open.
  const dockPlugins = useMemo(
    () =>
      Object.values(DESKTOP_PLUGINS).filter(
        (plugin) => !plugin.hidden && (!plugin.system || Boolean(windowsById[plugin.id]?.isOpen)),
      ),
    [windowsById],
  )
  const connectedNetwork = wifiNetworks.find((network) => network.id === connectedNetworkId) ?? wifiNetworks[0]

  // Magnification writes a CSS variable straight to the buttons, once per frame, without re-rendering.
  const updateDockScales = (pointerX: number | null) => {
    if (dockFrameRef.current) window.cancelAnimationFrame(dockFrameRef.current)
    dockFrameRef.current = window.requestAnimationFrame(() => {
      dockFrameRef.current = 0
      const influenceRadius = 150
      dockAppButtonRefs.current.forEach((buttonElement) => {
        if (!buttonElement) return
        if (pointerX === null) {
          buttonElement.style.setProperty('--dock-scale', '1')
          return
        }
        const rect = buttonElement.getBoundingClientRect()
        const centerX = rect.left + rect.width / 2
        const intensity = Math.max(0, 1 - Math.abs(centerX - pointerX) / influenceRadius)
        buttonElement.style.setProperty('--dock-scale', String(1 + intensity * 0.26))
      })
    })
  }

  useEffect(() => {
    let frame = 0
    let lastY = 0
    const evaluate = () => {
      frame = 0
      if (window.innerHeight - lastY <= 96) {
        setIsDockVisible(true)
        return
      }
      if (!dockAreaRef.current?.matches(':hover')) {
        setIsDockVisible(false)
      }
    }
    const onPointerMove = (event: PointerEvent) => {
      lastY = event.clientY
      if (!frame) frame = window.requestAnimationFrame(evaluate)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    if (!isAppleMenuOpen && !isSystemAboutOpen && !isWifiMenuOpen) return

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (isAppleMenuOpen && appleMenuRef.current && !appleMenuRef.current.contains(target)) {
        setIsAppleMenuOpen(false)
      }

      if (isSystemAboutOpen && aboutPanelRef.current && !aboutPanelRef.current.contains(target)) {
        setIsSystemAboutOpen(false)
      }

      if (isWifiMenuOpen && wifiMenuRef.current && !wifiMenuRef.current.contains(target)) {
        setIsWifiMenuOpen(false)
      }
    }

    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [isAppleMenuOpen, isSystemAboutOpen, isWifiMenuOpen])

  useEffect(() => {
    if (!isAppleMenuOpen && !isSystemAboutOpen && !isWifiMenuOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isWifiMenuOpen) {
          setIsWifiMenuOpen(false)
          return
        }

        if (isSystemAboutOpen) {
          setIsSystemAboutOpen(false)
          return
        }

        if (isAppleMenuOpen) {
          setIsAppleMenuOpen(false)
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isAppleMenuOpen, isSystemAboutOpen, isWifiMenuOpen])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setIsAppleMenuOpen(false)
        setIsWifiMenuOpen(false)
        onSpotlightOpenChange(!isSpotlightOpen)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isSpotlightOpen, onSpotlightOpenChange])

  useEffect(() => {
    if (!bouncingAppId) return
    const timeoutId = window.setTimeout(() => setBouncingAppId(null), 650)
    return () => window.clearTimeout(timeoutId)
  }, [bouncingAppId])

  useEffect(() => {
    if (!wifiError) return
    const timeoutId = window.setTimeout(() => setWifiError(null), 2600)
    return () => window.clearTimeout(timeoutId)
  }, [wifiError])

  // While previewing another day, the clock keeps the real time on the picked date.
  const clockNow = viewDate
    ? new Date(viewDate.getFullYear(), viewDate.getMonth(), viewDate.getDate(), now.getHours(), now.getMinutes())
    : now
  const { formattedTime, formattedDate } = formatDesktopDateTime({
    now: clockNow,
    locale,
    clockHourFormat: preferences.clockHourFormat,
    clockDateFormat: preferences.clockDateFormat,
  })

  const handleAppleLaunch = (id: AppId, query?: string) => {
    setIsAppleMenuOpen(false)
    onLaunchFromAppleMenu(id, query)
  }

  const handleSpotlightLaunch = (id: AppId, query?: string) => {
    onLaunchFromAppleMenu(id, query)
  }

  const handleWifiSelect = (network: WifiNetwork) => {
    if (network.outOfRange) {
      setWifiError(t('wifi.error.outOfRange', { ssid: network.ssid }))
      return
    }

    setConnectedNetworkId(network.id)
    setIsWifiMenuOpen(false)
  }

  const renderWifiSignal = (signal: number, muted = false) => {
    const levels = [1, 2, 3, 4]
    return (
      <span className={`wifi-signal ${muted ? 'wifi-signal--muted' : ''}`} aria-hidden="true">
        {levels.map((level) => (
          <span
            key={`wifi-level-${level}`}
            className={`wifi-signal__bar wifi-signal__bar--${level} ${level <= signal ? 'wifi-signal__bar--on' : ''}`}
          />
        ))}
      </span>
    )
  }

  const browserInfo = typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown browser'
  const platformInfo = typeof navigator !== 'undefined' ? navigator.platform : 'Unknown platform'
  const resolutionInfo = typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : 'Unknown'
  const logicalResolutionInfo =
    typeof window !== 'undefined' ? `${window.screen.width}x${window.screen.height}` : 'Unknown'
  const appVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.0.0'
  const appBuildDate =
    typeof __APP_BUILD_DATE__ !== 'undefined'
      ? new Date(__APP_BUILD_DATE__).toLocaleString(locale === 'it' ? 'it-IT' : 'en-US')
      : 'Unknown'
  const isMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform)
  const usedStorageValue = Math.min(2 + windows.filter((item) => item.isOpen).length * 0.37, 14.8)

  return (
    <>
      {wifiError ? (
        <div className="wifi-toast absolute top-10 right-3 z-40 max-w-[340px] rounded-lg border px-3 py-2 text-sm">
          {wifiError}
        </div>
      ) : null}

      {isSpotlightOpen ? (
        <CommandPalette
          locale={locale}
          t={t}
          preferences={preferences}
          onClose={() => onSpotlightOpenChange(false)}
          onLaunch={handleSpotlightLaunch}
        />
      ) : null}

      {isSystemAboutOpen ? (
        <section className="system-about-backdrop absolute inset-0 z-29 grid place-items-center px-4">
          <div ref={aboutPanelRef} className="system-about-card w-[min(92vw,520px)] rounded-2xl border p-5">
            <header className="flex items-center gap-3">
              <img src={resolveAssetPath('/icons/daveos.svg')} alt="" aria-hidden="true" className="system-about-logo h-9 w-9 rounded-lg" />
              <div>
                <h2 className="m-0 text-lg font-semibold">{t('about.system.title')}</h2>
                <p className="m-0 text-sm opacity-80">
                  {t('about.system.versionBuild', { version: appVersion, build: appBuildDate })}
                </p>
              </div>
            </header>

            <div className="mt-4 inline-flex rounded-lg border border-(--app-border) bg-(--app-surface-2) p-1">
              <button
                type="button"
                className={`system-about-tab rounded-md px-2.5 py-1 text-xs ${aboutTab === 'overview' ? 'system-about-tab--active' : ''}`}
                onClick={() => setAboutTab('overview')}
              >
                {t('about.system.tab.overview')}
              </button>
              <button
                type="button"
                className={`system-about-tab rounded-md px-2.5 py-1 text-xs ${aboutTab === 'displays' ? 'system-about-tab--active' : ''}`}
                onClick={() => setAboutTab('displays')}
              >
                {t('about.system.tab.displays')}
              </button>
              <button
                type="button"
                className={`system-about-tab rounded-md px-2.5 py-1 text-xs ${aboutTab === 'storage' ? 'system-about-tab--active' : ''}`}
                onClick={() => setAboutTab('storage')}
              >
                {t('about.system.tab.storage')}
              </button>
            </div>

            {aboutTab === 'overview' ? (
              <div className="system-about-grid mt-4 text-sm">
                <span>{t('about.system.field.theme')}</span><strong>{preferences.theme}</strong>
                <span>{t('about.system.field.wallpaper')}</span><strong>{preferences.wallpaper}</strong>
                <span>{t('about.system.field.language')}</span><strong>{locale.toUpperCase()}</strong>
                <span>{t('about.system.field.clock')}</span><strong>{formattedDate} {formattedTime}</strong>
                <span>{t('about.system.field.platform')}</span><strong>{platformInfo}</strong>
                <span>{t('about.system.field.browser')}</span><strong className="truncate" title={browserInfo}>{browserInfo}</strong>
                <span>{t('about.system.field.openApps')}</span><strong>{windows.filter((item) => item.isOpen).length}</strong>
              </div>
            ) : null}

            {aboutTab === 'displays' ? (
              <div className="system-about-grid mt-4 text-sm">
                <span>{t('about.system.field.display')}</span><strong>{t('about.system.value.displayName')}</strong>
                <span>{t('about.system.field.activeResolution')}</span><strong>{resolutionInfo}</strong>
                <span>{t('about.system.field.logicalResolution')}</span><strong>{logicalResolutionInfo}</strong>
                <span>{t('about.system.field.refreshRate')}</span><strong>{t('about.system.value.refreshRate')}</strong>
                <span>{t('about.system.field.colorProfile')}</span><strong>{t('about.system.value.colorProfile')}</strong>
                <span>{t('about.system.field.nightShift')}</span><strong>{t('about.system.value.off')}</strong>
              </div>
            ) : null}

            {aboutTab === 'storage' ? (
              <div className="system-about-grid mt-4 text-sm">
                <span>{t('about.system.field.systemVolume')}</span><strong>{t('about.system.value.systemVolume')}</strong>
                <span>{t('about.system.field.used')}</span><strong>{usedStorageValue.toFixed(1)} GB</strong>
                <span>{t('about.system.field.available')}</span><strong>{(64 - usedStorageValue).toFixed(1)} GB</strong>
                <span>{t('about.system.field.capacity')}</span><strong>64.0 GB</strong>
                <span>{t('about.system.field.apps')}</span><strong>{t('about.system.value.appsActive', { count: String(windows.filter((item) => item.isOpen).length) })}</strong>
                <span>{t('about.system.field.recommendedAction')}</span><strong>{t('about.system.value.recommendedAction')}</strong>
              </div>
            ) : null}

            <div className="mt-4 flex items-center justify-between gap-3">
              <button
                type="button"
                className="system-about-link text-xs"
                onClick={() => {
                  setIsSystemAboutOpen(false)
                  onLaunchFromAppleMenu('privacy')
                }}
              >
                {t('about.system.action.privacy')}
              </button>
              <button className="system-about-close rounded-lg px-3 py-1.5" onClick={() => setIsSystemAboutOpen(false)}>
                {t('about.system.action.ok')}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      <header className="menu-bar absolute top-0 right-0 left-0 z-20 flex h-8 items-center justify-between px-2.5">
        <div className="flex min-w-0 items-center gap-0.5">
          <div ref={appleMenuRef} className="relative">
            <button
              className="menu-bar__apple inline-flex h-6 items-center gap-1.5 font-semibold"
              aria-expanded={isAppleMenuOpen}
              aria-haspopup="menu"
              onClick={() => {
                setIsAppleMenuOpen((prev) => !prev)
              }}
            >
              <DaveOsLogo className="menu-bar__brand-icon h-3.5 w-3.5" />
              {t('menu.daveos.label')}
            </button>

            {isAppleMenuOpen ? (
              <section className="menu-bar__apple-menu popover absolute top-[calc(100%+6px)] left-0 z-30 min-w-60 rounded-xl p-1.5 text-[13px]" role="menu">
                <button className="menu-bar__apple-item" onClick={() => {
                  setIsAppleMenuOpen(false)
                  setAboutTab('overview')
                  setIsSystemAboutOpen(true)
                }}>{t('menu.daveos.about')}</button>
                <button className="menu-bar__apple-item" onClick={() => handleAppleLaunch('settings', 'software-update')}>{t('menu.daveos.softwareUpdate')}</button>
                <button className="menu-bar__apple-item" onClick={() => handleAppleLaunch('settings')}>{t('menu.daveos.systemSettings')}</button>
                <button className="menu-bar__apple-item" onClick={() => handleAppleLaunch('terminal')}>{t('menu.daveos.terminal')}</button>
                <button className="menu-bar__apple-item" onClick={() => handleAppleLaunch('privacy')}>{t('menu.daveos.privacy')}</button>
                <div className="menu-bar__apple-separator" aria-hidden="true" />
                <button className="menu-bar__apple-item" onClick={() => {
                  setIsAppleMenuOpen(false)
                  onPowerAction('sleep')
                }}>{t('start.power.sleep')}</button>
                <button className="menu-bar__apple-item" onClick={() => {
                  setIsAppleMenuOpen(false)
                  onPowerAction('restart')
                }}>{t('start.power.restart')}</button>
                <button className="menu-bar__apple-item" onClick={() => {
                  setIsAppleMenuOpen(false)
                  onPowerAction('shutdown')
                }}>{t('start.power.shutdown')}</button>
              </section>
            ) : null}
          </div>
          <span className="menu-bar__active-app truncate px-2">
            {windows
              .filter((windowItem) => windowItem.isOpen && !windowItem.isMinimized)
              .sort((a, b) => b.zIndex - a.zIndex)
              .map((windowItem) => t(DESKTOP_PLUGINS[windowItem.id].titleKey))[0] ?? 'Finder'}
          </span>
          <span className="menu-bar__item hidden md:inline">File</span>
          <span className="menu-bar__item hidden md:inline">Edit</span>
          <span className="menu-bar__item hidden md:inline">View</span>
          <span className="menu-bar__item hidden md:inline">Window</span>
          <span className="menu-bar__item hidden lg:inline">Help</span>
        </div>
        <div className="menu-bar__clock flex items-center gap-2" aria-label={t('desktop.clock.label')}>
          <button
            type="button"
            data-palette-toggle
            className="menu-bar__search-btn inline-flex h-6 items-center gap-1.5 rounded-md px-1.5"
            onClick={() => {
              setIsAppleMenuOpen(false)
              setIsSystemAboutOpen(false)
              setIsWifiMenuOpen(false)
              onSpotlightOpenChange(!isSpotlightOpen)
            }}
            aria-expanded={isSpotlightOpen}
            aria-label={t('palette.label')}
            title={t('palette.label')}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M15.5 14h-.79l-.28-.27a6 6 0 10-.71.71l.27.28v.79L20 21.5 21.5 20l-6-6zm-5.5 0A4.5 4.5 0 1110 5a4.5 4.5 0 010 9z"
              />
            </svg>
            <kbd className="menu-bar__kbd hidden md:inline">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
          </button>

          <div ref={wifiMenuRef} className="relative">
            <button
              type="button"
              className="menu-bar__search-btn inline-grid h-6 w-6 place-items-center rounded-md"
              onClick={() => {
                setIsAppleMenuOpen(false)
                setIsSystemAboutOpen(false)
                onSpotlightOpenChange(false)
                setIsWifiMenuOpen((prev) => !prev)
              }}
              aria-expanded={isWifiMenuOpen}
              aria-label="Wi-Fi"
              title={connectedNetwork.ssid}
            >
              {renderWifiSignal(connectedNetwork.signal)}
            </button>

            {isWifiMenuOpen ? (
              <section className="wifi-menu popover popover--right absolute top-[calc(100%+6px)] right-0 z-30 min-w-[280px] rounded-xl p-1.5 text-[13px]">
                <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wide opacity-70">{t('wifi.title')}</p>
                {wifiNetworks.map((network) => {
                  const isConnected = network.id === connectedNetworkId

                  return (
                    <button
                      key={network.id}
                      type="button"
                      className={`wifi-menu__item ${isConnected ? 'wifi-menu__item--connected' : ''}`}
                      onClick={() => handleWifiSelect(network)}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{network.ssid}</span>
                        <span className="block text-xs opacity-70">
                          {network.outOfRange
                            ? t('wifi.status.outOfRange')
                            : isConnected
                              ? t('wifi.status.connected')
                              : t('wifi.status.available')}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-2">
                        {renderWifiSignal(network.signal, Boolean(network.outOfRange))}
                        {isConnected ? <span className="text-xs">✓</span> : null}
                      </span>
                    </button>
                  )
                })}
              </section>
            ) : null}
          </div>

          {canPickDate ? (
            <span className="relative hidden sm:inline-flex">
              {/* Easter egg: preview the seasonal theme on another day. */}
              <button
                type="button"
                className="menu-bar__date"
                title={t('desktop.clock.pickDate')}
                aria-label={`${formattedDate}. ${t('desktop.clock.pickDate')}`}
                data-preview={viewDate ? 'true' : undefined}
                onClick={() => {
                  const input = datePickerRef.current
                  if (!input) return
                  input.value = isoDate(clockNow)
                  try {
                    input.showPicker()
                  } catch {
                    input.focus()
                  }
                }}
              >
                {formattedDate}
              </button>
              <input
                ref={datePickerRef}
                type="date"
                className="menu-bar__date-input"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(event) => onViewDateChange(event.target.value || null)}
              />
            </span>
          ) : (
            <span className="hidden sm:inline">{formattedDate}</span>
          )}
          <span className="pr-1">{formattedTime}</span>
        </div>
      </header>

      <div
        ref={dockAreaRef}
        className={`mac-dock-zone absolute right-0 bottom-0 left-0 z-24 flex justify-center pb-[max(12px,var(--safe-area-bottom))] ${isDockVisible ? 'mac-dock-zone--visible' : ''}`}
        onPointerEnter={() => setIsDockVisible(true)}
      >
        <div className="relative">
          <footer
            className={`mac-dock glass glass-blur relative flex items-end gap-2 px-2.5 py-2.5 ${isDockVisible ? 'mac-dock--visible' : 'mac-dock--hidden'}`}
            aria-label={t('dock.label')}
            onPointerMove={(event) => updateDockScales(event.clientX)}
            onPointerLeave={() => updateDockScales(null)}
          >
            {dockPlugins.map((plugin, index) => {
              const state = windowsById[plugin.id]
              const isOpen = Boolean(state?.isOpen)
              const isMinimized = Boolean(state?.isMinimized)
              const appIcon = resolveAppIcon(plugin.id, preferences)

              return (
                <div key={plugin.id} className="contents">
                  {plugin.id === 'help' || (plugin.system && !dockPlugins[index - 1]?.system) ? (
                    <span className="mac-dock__separator" aria-hidden="true" />
                  ) : null}
                  <button
                    ref={(element) => {
                      dockAppButtonRefs.current[index] = element
                    }}
                    className={`mac-dock__icon-btn ${isBareIcon(appIcon) ? 'mac-dock__icon-btn--bare' : ''} ${bouncingAppId === plugin.id ? 'mac-dock__icon-btn--bounce' : ''}`}
                    onClick={() => {
                      if (!isOpen) setBouncingAppId(plugin.id)
                      onTaskbarAppClick(plugin.id, isOpen, isMinimized)
                    }}
                    aria-label={t(plugin.titleKey)}
                    aria-pressed={isOpen && !isMinimized}
                  >
                    {renderAppIcon(appIcon, 'h-8 w-8 object-contain')}
                    <span className="mac-dock__label" aria-hidden="true">{t(plugin.titleKey)}</span>
                    {isOpen ? <span className="mac-dock__dot" aria-hidden="true" /> : null}
                  </button>
                </div>
              )
            })}
          </footer>
        </div>
      </div>
    </>
  )
})
