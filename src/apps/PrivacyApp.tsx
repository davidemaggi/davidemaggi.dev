import { useId } from 'react'
import type { ReactNode } from 'react'
import type { DesktopAppProps } from '../desktop/types'
import { resolveAssetPath } from '../desktop/utils/assetPath'
import { Icon } from '../desktop-shell/components/Icon'

type Translate = (key: string, vars?: Record<string, string>) => string

/** Bump this whenever the text changes in substance (the "Changes" section promises it). */
const LAST_UPDATED = '2026-12-05'

const SECTIONS = [
  'controller',
  'analytics',
  'logs',
  'device',
  'thirdParties',
  'notHappening',
  'rights',
  'changes',
] as const

type SectionId = (typeof SECTIONS)[number]

const GLANCE = ['cookies', 'ads', 'selfHosted', 'dnt'] as const

const LOCAL_STORAGE_KEYS = [
  { key: 'desktop.windows.v1', textKey: 'windows' },
  { key: 'desktop.locale.v1', textKey: 'locale' },
  { key: 'desktop.preferences.v1', textKey: 'preferences' },
  { key: 'daveos.unlocks.v1', textKey: 'unlocks' },
] as const

const SESSION_STORAGE_KEYS = [
  { key: 'daveos.booted.v1', textKey: 'booted' },
  { key: 'daveos.blog.intro.v1', textKey: 'blogIntro' },
  { key: 'daveos.blog.feed.v1', textKey: 'blogFeed' },
  { key: 'daveos.github.<repo>', textKey: 'github' },
] as const

const THIRD_PARTIES = [
  { id: 'fonts', hosts: ['fonts.googleapis.com', 'fonts.gstatic.com'], whenKey: 'always' },
  { id: 'github', hosts: ['api.github.com'], whenKey: 'appStore' },
  { id: 'sites', hosts: ['monkeyproof.dev', 'cv.davidemaggi.dev'], whenKey: 'apps' },
] as const

const INLINE_TOKEN = /(`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g

/**
 * Translations stay plain strings: `code` and [label](href) are the only markup they may carry,
 * rendered here as <code> and links. Anything else is printed as text, never as HTML.
 */
function renderInline(text: string): ReactNode[] {
  return text.split(INLINE_TOKEN).map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
      return <code key={index}>{part.slice(1, -1)}</code>
    }
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part)
    if (link) {
      const [, label, href] = link
      const isExternal = href.startsWith('http')
      return (
        <a key={index} href={href} {...(isExternal ? { target: '_blank', rel: 'noreferrer' } : {})}>
          {label}
        </a>
      )
    }
    return part
  })
}

const P = ({ children, className = '' }: { children: string; className?: string }) => (
  <p className={className}>{renderInline(children)}</p>
)

function StorageList({ title, items, t }: {
  title: string
  items: ReadonlyArray<{ key: string; text: string }>
  t: Translate
}) {
  return (
    <div className="privacy-storage">
      <h3>{title}</h3>
      <dl className="privacy-rows" aria-label={title}>
        {items.map((item) => (
          <div key={item.key} className="privacy-row">
            <dt>
              <code>{item.key}</code>
            </dt>
            <dd>{t(item.text)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function Section({ domId, title, children }: { domId: string; title: string; children: ReactNode }) {
  return (
    <section id={domId} className="privacy-section" aria-labelledby={`${domId}-title`}>
      <h2 id={`${domId}-title`}>{title}</h2>
      {children}
    </section>
  )
}

export function PrivacyApp({ i18nApi }: DesktopAppProps) {
  const t: Translate = i18nApi?.t ?? ((key: string) => key)
  const locale = i18nApi?.locale ?? 'en'
  // The phone switcher renders a second, scaled-down copy of the app: keep anchor ids unique.
  const idPrefix = useId().replace(/:/g, '')
  const sectionId = (id: SectionId) => `${idPrefix}-privacy-${id}`

  const updatedLabel = new Intl.DateTimeFormat(locale === 'it' ? 'it-IT' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${LAST_UPDATED}T12:00:00`))

  const jumpTo = (id: SectionId) => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById(sectionId(id))?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <div className="@container h-full overflow-auto bg-(--app-surface-1) text-(--window-text)">
      <header className="privacy-hero">
        <div className="mx-auto max-w-5xl px-5 pt-7 pb-6 @2xl:px-8 @2xl:pt-9">
          <div className="flex items-center gap-3.5">
            <img src={resolveAssetPath('/icons/apps/privacy.svg')} alt="" width={52} height={52} className="h-13 w-13 shrink-0" />
            <h1 className="m-0 font-display text-3xl font-semibold tracking-tight @2xl:text-4xl">{t('app.privacy.title')}</h1>
          </div>
          <p className="privacy-lede m-0 mt-4">{t('privacy.lede')}</p>
          <p className="m-0 mt-3 text-[12.5px] text-(--app-muted)">
            {t('privacy.updated')}: <time dateTime={LAST_UPDATED}>{updatedLabel}</time>
          </p>

          <ul className="m-0 mt-5 grid list-none grid-cols-2 gap-2 p-0 @3xl:grid-cols-4" aria-label={t('privacy.glance.label')}>
            {GLANCE.map((item) => (
              <li key={item} className="profile-chip">
                <span className="profile-info-icon h-7! w-7! rounded-lg!" aria-hidden="true">
                  <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.6} />
                </span>
                <span className="text-[13px] font-medium">{t(`privacy.glance.${item}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-8 px-5 pt-6 pb-12 @2xl:px-8 @3xl:grid-cols-[188px_minmax(0,1fr)]">
        <nav className="privacy-toc hidden @3xl:block" aria-label={t('privacy.toc')}>
          <p className="privacy-toc__title">{t('privacy.toc')}</p>
          <ul>
            {SECTIONS.map((id) => (
              <li key={id}>
                <a
                  href={`#${sectionId(id)}`}
                  onClick={(event) => {
                    event.preventDefault()
                    jumpTo(id)
                  }}
                >
                  {t(`privacy.section.${id}`)}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <article className="privacy-prose min-w-0">
          <Section domId={sectionId('controller')} title={t('privacy.section.controller')}>
            <P>{t('privacy.controller.p1')}</P>
          </Section>

          <Section domId={sectionId('analytics')} title={t('privacy.section.analytics')}>
            <P>{t('privacy.analytics.p1')}</P>
            <P>{t('privacy.analytics.p2')}</P>
            <P>{t('privacy.analytics.p3')}</P>
            <P>{t('privacy.analytics.p4')}</P>
            <P className="privacy-basis">{t('privacy.analytics.basis')}</P>
          </Section>

          <Section domId={sectionId('logs')} title={t('privacy.section.logs')}>
            <P>{t('privacy.logs.p1')}</P>
            <P className="privacy-basis">{t('privacy.logs.basis')}</P>
          </Section>

          <Section domId={sectionId('device')} title={t('privacy.section.device')}>
            <P>{t('privacy.device.p1')}</P>
            <StorageList
              t={t}
              title={t('privacy.device.local.title')}
              items={LOCAL_STORAGE_KEYS.map((item) => ({ key: item.key, text: `privacy.device.local.${item.textKey}` }))}
            />
            <StorageList
              t={t}
              title={t('privacy.device.session.title')}
              items={SESSION_STORAGE_KEYS.map((item) => ({ key: item.key, text: `privacy.device.session.${item.textKey}` }))}
            />
            <P>{t('privacy.device.handoff')}</P>
          </Section>

          <Section domId={sectionId('thirdParties')} title={t('privacy.section.thirdParties')}>
            <P>{t('privacy.third.p1')}</P>
            <ul className="privacy-rows privacy-third">
              {THIRD_PARTIES.map((party) => (
                <li key={party.id} className="privacy-row">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <h3 className="m-0">{t(`privacy.third.${party.id}.title`)}</h3>
                    <span className="privacy-when">{t(`privacy.third.when.${party.whenKey}`)}</span>
                  </div>
                  <p className="privacy-hosts">
                    {party.hosts.map((host) => (
                      <code key={host}>{host}</code>
                    ))}
                  </p>
                  <P>{t(`privacy.third.${party.id}.body`)}</P>
                </li>
              ))}
            </ul>
            <P>{t('privacy.third.feed')}</P>
            <P>{t('privacy.third.links')}</P>
            <P>{t('privacy.third.email')}</P>
          </Section>

          <Section domId={sectionId('notHappening')} title={t('privacy.section.notHappening')}>
            <ul className="privacy-checklist">
              {(['cookies', 'trackers', 'input', 'sharing'] as const).map((item) => (
                <li key={item}>
                  <Icon name="x" className="mt-[0.3em] h-3.5 w-3.5 text-(--accent)" strokeWidth={2.6} />
                  <span>{t(`privacy.not.${item}`)}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section domId={sectionId('rights')} title={t('privacy.section.rights')}>
            <P>{t('privacy.rights.p1')}</P>
            <P>{t('privacy.rights.p2')}</P>
          </Section>

          <Section domId={sectionId('changes')} title={t('privacy.section.changes')}>
            <P>{t('privacy.changes.p1')}</P>
          </Section>
        </article>
      </div>
    </div>
  )
}
