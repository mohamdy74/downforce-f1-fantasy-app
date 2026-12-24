// Bottom navigation (website tabs, in order): Paddock, Predict,
// Standings, 1v1, Weekend. Icon + 11px label, red active. Fixed at the
// bottom with safe-area padding; content keeps pb-24 clearance so
// nothing hides behind it.

import type { ReactNode } from 'react'
import { IconCalendar, IconFlag, IconHome, IconShield, IconTrophy } from './icons'
import { t, useLang, type MessageKey } from '../lib/i18n'

export type NavTab = 'home' | 'predict' | 'standings' | 'h2h' | 'weekend'

/* Re-audit P1: the active tab was colour-only (red vs grey text,
   same outline icon). Now the active tab gets a FILLED icon AND a
   2px red indicator bar, so it reads without colour. */
const NAV: { id: NavTab; labelKey: MessageKey; icon: (p: { filled?: boolean }) => ReactNode }[] = [
  { id: 'home', labelKey: 'nav.home', icon: IconHome },
  { id: 'predict', labelKey: 'nav.predict', icon: IconFlag },
  { id: 'standings', labelKey: 'nav.standings', icon: IconTrophy },
  { id: 'h2h', labelKey: 'nav.h2h', icon: IconShield },
  { id: 'weekend', labelKey: 'nav.weekend', icon: IconCalendar },
]

export function BottomNav({ tab, onNavigate }: {
  /** Current tab; 'profile' / 'rules' / 'results' leave every item inactive. */
  tab: NavTab | 'profile' | 'rules' | 'results'
  onNavigate: (t: NavTab) => void
}) {
  const { lang, dir } = useLang()
  const activeIndex = NAV.findIndex((item) => item.id === tab)
  const pillShift = dir === 'rtl' ? -activeIndex * 100 : activeIndex * 100
  return (
    <nav
      className="fixed bottom-0 left-1/2 z-10 w-full max-w-xl -translate-x-1/2 px-3 pb-[max(env(safe-area-inset-bottom,0px),12px)]"
      aria-label={t('nav.sections', lang)}
    >
      <div className="bottom-nav relative flex rounded-full border border-line bg-surface-elevated px-1.5 py-1.5">
        {activeIndex >= 0 && (
          <span
            aria-hidden="true"
            className="df-nav-pill pointer-events-none absolute left-1.5 top-2.5 flex w-[calc((100%-0.75rem)/5)] justify-center"
            style={{ transform: `translateX(${pillShift}%)` }}
          >
            <span className="h-9 w-9 rounded-full bg-f1red shadow-[0_4px_14px_rgba(227,0,3,0.45)]" />
          </span>
        )}
        {NAV.map((item) => {
          const active = tab === item.id
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`press tap-target relative z-10 flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1 text-2xs ${active ? 'font-bold text-f1red-text' : 'font-medium text-muted'}`}
            >
              <span aria-hidden="true" className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${active ? 'text-white' : ''}`}>
                <Icon filled={active} />
              </span>
              {/* The span forces the 11px label size: the global
                  `button { font-size: 16px }` rule (no-iOS-zoom) would
                  otherwise override the button's own text-2xs. */}
              <span className="text-2xs leading-none tracking-wide">{t(item.labelKey, lang)}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
