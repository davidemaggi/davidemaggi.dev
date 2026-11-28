import { useEffect, useState } from 'react'
import type { DesktopAppProps } from '../desktop/types'
import { CV } from '../desktop/resources/cv'
import { Icon } from '../desktop-shell/components/Icon'

type Translate = (key: string, vars?: Record<string, string>) => string
type SiteStatus = 'checking' | 'online' | 'offline'

/**
 * Asks whether cv.davidemaggi.dev answers at all. A `no-cors` request can't read the response,
 * but it only rejects when the host is unreachable (no DNS, no server, timeout), which is
 * exactly the "not online yet" case.
 */
function useSiteStatus(url: string, attempt: number): SiteStatus {
  const [result, setResult] = useState<{ attempt: number; status: SiteStatus } | null>(null)

  useEffect(() => {
    let isCancelled = false
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), CV.probeTimeoutMs)
    fetch(url, { mode: 'no-cors', cache: 'no-store', signal: controller.signal })
      .then(() => !isCancelled && setResult({ attempt, status: 'online' }))
      .catch(() => !isCancelled && setResult({ attempt, status: 'offline' }))
      .finally(() => window.clearTimeout(timer))
    return () => {
      isCancelled = true
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [url, attempt])

  return result?.attempt === attempt ? result.status : 'checking'
}

function NotFound({ t, onRetry, onOpenExperience }: { t: Translate; onRetry: () => void; onOpenExperience?: () => void }) {
  return (
    <div className="cv-404" role="alert">
      <div className="cv-404__code" aria-hidden="true">
        <span>4</span>
        <img src="/icons/apps/cv.svg" alt="" className="cv-404__icon" />
        <span>4</span>
      </div>
      <h1 className="cv-404__title">{t('cv.404.title')}</h1>
      <p className="cv-404__text">{t('cv.404.text')}</p>
      <pre className="cv-404__log" aria-hidden="true">
        {`$ open cv.davidemaggi.dev\n${t('cv.404.log')}`}
      </pre>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {onOpenExperience ? (
          <button type="button" className="app-control" onClick={onOpenExperience}>
            <Icon name="briefcase" className="h-4 w-4" />
            {t('cv.404.experience')}
          </button>
        ) : null}
        <button type="button" className="app-control" onClick={onRetry}>
          <Icon name="refresh" className="h-4 w-4" />
          {t('cv.404.retry')}
        </button>
      </div>
    </div>
  )
}

/** A window onto cv.davidemaggi.dev, like the blog reader, with a 404 page while the site is offline. */
export function CvApp({ i18nApi, desktopApi }: DesktopAppProps) {
  const t: Translate = i18nApi?.t ?? ((key: string) => key)
  const [attempt, setAttempt] = useState(0)
  const [loadedAttempt, setLoadedAttempt] = useState<number | null>(null)
  const status = useSiteStatus(CV.url, attempt)
  const displayUrl = CV.url.replace(/^https?:\/\//, '')
  const isFrameLoaded = loadedAttempt === attempt

  return (
    <div className="mp cv @container flex h-full flex-col">
      <div className="mp-reader__bar">
        <span className="mp-reader__url" title={CV.url}>
          <Icon name="lock" className="h-3.5 w-3.5 shrink-0 opacity-70" />
          <span className="truncate">{displayUrl}</span>
        </span>
        {status === 'online' ? (
          <a className="app-control" href={CV.url} target="_blank" rel="noreferrer" aria-label={t('cv.openExternal')}>
            <Icon name="externalLink" className="h-4 w-4" />
            <span className="hidden @md:inline">{t('cv.openExternal')}</span>
          </a>
        ) : null}
      </div>

      <div className="relative min-h-0 flex-1">
        {status === 'offline' ? (
          <NotFound
            t={t}
            onRetry={() => setAttempt((value) => value + 1)}
            onOpenExperience={desktopApi ? () => desktopApi.openApp('calendar') : undefined}
          />
        ) : (
          <>
            {!isFrameLoaded ? (
              <div className="mp-reader__loading" role="status">
                <span className="mp-reader__spinner" aria-hidden="true" />
                {t('cv.loading')}
              </div>
            ) : null}
            {status === 'online' ? (
              <iframe
                key={attempt}
                src={CV.url}
                title={t('app.cv.title')}
                className="mp-reader__frame"
                onLoad={() => setLoadedAttempt(attempt)}
                sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-downloads"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}
