// Bottom navigation (mockups' own nav, spec §4.2): exactly 5 items,
// icon + label, red active. Fixed at the bottom with safe-area padding;
// content keeps pb-24 clearance so nothing hides behind it.

import type { ReactNode } from 'react'
import { IconCalendar, IconFlag, IconHome, IconMedal, IconTrophy } from './icons'

export type NavTab = 'home' | 'schedule' | 'results' | 'standings' | 'predict'

const NAV: { id: NavTab; label: string; icon: ReactNode }[] = [
  { id: 'home', label: 'Home', icon: <IconHome /> },
  { id: 'schedule', label: 'Schedule', icon: <IconCalendar /> },
  { id: 'results', label: 'Results', icon: <IconMedal /> },
  { id: 'standings', label: 'Standings', icon: <IconTrophy /> },
  { id: 'predict', label: 'Predict', icon: <IconFlag /> },
]

export function BottomNav({ tab, onNavigate }: {
  /** Current tab; 'profile' leaves every item inactive. */
  tab: NavTab | 'profile'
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
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`press tap-target flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${active ? 'text-f1red-text' : 'text-muted'}`}
            >
              {item.icon}
              {/* The span forces the 11px label size: the global
                  `button { font-size: 16px }` rule (no-iOS-zoom) would
                  otherwise override the button's own text-[11px]. */}
              <span className="text-[11px]">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
