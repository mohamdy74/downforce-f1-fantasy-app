// Bottom navigation (website tabs, in order): Paddock, Predict,
// Standings, 1v1, Weekend. Icon + 11px label, red active. Fixed at the
// bottom with safe-area padding; content keeps pb-24 clearance so
// nothing hides behind it.

import type { ReactNode } from 'react'
import { IconCalendar, IconFlag, IconHome, IconShield, IconTrophy } from './icons'

export type NavTab = 'home' | 'predict' | 'standings' | 'h2h' | 'weekend'

/* Re-audit P1: the active tab was colour-only (red vs grey text,
   same outline icon). Now the active tab gets a FILLED icon AND a
   2px red indicator bar, so it reads without colour. */
const NAV: { id: NavTab; label: string; icon: (p: { filled?: boolean }) => ReactNode }[] = [
  { id: 'home', label: 'Paddock', icon: IconHome },
  { id: 'predict', label: 'Predict', icon: IconFlag },
  { id: 'standings', label: 'Standings', icon: IconTrophy },
  { id: 'h2h', label: '1v1', icon: IconShield },
  { id: 'weekend', label: 'Weekend', icon: IconCalendar },
]

export function BottomNav({ tab, onNavigate }: {
  /** Current tab; 'profile' / 'rules' / 'results' leave every item inactive. */
  tab: NavTab | 'profile' | 'rules' | 'results'
  onNavigate: (t: NavTab) => void
}) {
  return (
    <nav
      className="fixed bottom-0 left-1/2 z-10 w-full max-w-xl -translate-x-1/2 border-t border-line bg-carbon pb-[env(safe-area-inset-bottom,0px)]"
      aria-label="Sections"
    >
      <div className="flex">
        {NAV.map((item) => {
          const active = tab === item.id
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`press tap-target relative flex min-h-16 flex-1 flex-col items-center justify-center gap-1 py-1 text-2xs font-semibold ${active ? 'text-f1red-text' : 'text-muted'}`}
            >
              {active && <span aria-hidden="true" className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-f1red-text" />}
              <Icon filled={active} />
              {/* The span forces the 11px label size: the global
                  `button { font-size: 16px }` rule (no-iOS-zoom) would
                  otherwise override the button's own text-2xs. */}
              <span className="text-2xs">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
