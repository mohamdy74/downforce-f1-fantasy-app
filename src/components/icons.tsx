// Inline SVG icons — one consistent 2px-stroke outline family.
// No emoji as structural icons. Decorative icons are aria-hidden;
// icon-only buttons carry their own aria-label.

import type { ReactNode } from 'react'

function Svg({ children, size = 20, filled = false }: {
  children: ReactNode
  size?: number
  filled?: boolean
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={true}
      focusable="false"
    >
      {children}
    </svg>
  )
}

export const IconBell = ({ filled = false }: { filled?: boolean } = {}) => (
  <Svg filled={filled}>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </Svg>
)
export const IconCheck = () => (
  <Svg>
    <path d="M20 6 9 17l-5-5" />
  </Svg>
)
export const IconPlus = () => (
  <Svg>
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </Svg>
)
export const IconChevronUp = () => (
  <Svg>
    <path d="m18 15-6-6-6 6" />
  </Svg>
)
export const IconChevronDown = () => (
  <Svg>
    <path d="m6 9 6 6 6-6" />
  </Svg>
)
export const IconX = () => (
  <Svg>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </Svg>
)
export const IconDotsVertical = () => (
  <Svg filled>
    <circle cx="12" cy="5" r="1.6" />
    <circle cx="12" cy="12" r="1.6" />
    <circle cx="12" cy="19" r="1.6" />
  </Svg>
)
export const IconChevronLeft = () => (
  <Svg>
    <path d="m15 18-6-6 6-6" />
  </Svg>
)
export const IconChevronRight = () => (
  <Svg>
    <path d="m9 18 6-6-6-6" />
  </Svg>
)
/** Shield (matches the website header's shield next to RULES). */
export const IconShield = ({ filled = false }: { filled?: boolean } = {}) => (
  <Svg filled={filled}>
    <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
  </Svg>
)
/** Gear for the Admin menu item. */
export const IconSettings = () => (
  <Svg>
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
)
export const IconInfo = () => (
  <Svg>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4" />
    <path d="M12 8h.01" />
  </Svg>
)
/* Nav icons (20px, same 2px-stroke outline family, aria-hidden — the
   text label is present). Size matches the website's bottom bar
   (h-5 w-5); the other 16px icons below are not nav icons. */
export const IconHome = ({ filled = false }: { filled?: boolean } = {}) => (
  <Svg size={20} filled={filled}>
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <path d="M9 22V12h6v10" />
  </Svg>
)
export const IconFlag = ({ size = 20, filled = false }: { size?: number; filled?: boolean } = {}) => (
  <Svg size={size} filled={filled}>
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
    <path d="M4 22v-7" />
  </Svg>
)
export const IconTrophy = ({ filled = false }: { filled?: boolean } = {}) => (
  <Svg size={20} filled={filled}>
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </Svg>
)
export const IconCalendar = ({ filled = false }: { filled?: boolean } = {}) => {
  if (!filled) {
    return (
      <Svg size={20}>
        <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
        <path d="M16 2v4" />
        <path d="M8 2v4" />
        <path d="M3 10h18" />
      </Svg>
    )
  }
  // Filled variant (active nav tab): the rect fills currentColor and the
  // binder tabs + divider are cut out in the nav background colour
  // (--color-carbon is the BottomNav bg in both themes), so the calendar
  // stays readable instead of a solid red square (Dec 7 audit P1-6).
  // The hanger strokes above the rect are the same colour as the nav
  // background, so only the notches inside the rect read.
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" aria-hidden={true} focusable="false">
      <rect width="18" height="18" x="3" y="4" rx="2" ry="2" fill="currentColor" />
      <g stroke="var(--color-carbon)" strokeWidth="2" strokeLinecap="round">
        <path d="M16 2v4" />
        <path d="M8 2v4" />
        <path d="M3 10h18" />
      </g>
    </svg>
  )
}
export const IconUserCircle = () => (
  <Svg size={16}>
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="10" r="4" />
    <path d="M18 20a6 6 0 0 0-12 0" />
  </Svg>
)
/** Sun (shown in dark mode — tap to go light). */
export const IconSun = () => (
  <Svg>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2" />
    <path d="M12 20v2" />
    <path d="m4.93 4.93 1.41 1.41" />
    <path d="m17.66 17.66 1.41 1.41" />
    <path d="M2 12h2" />
    <path d="M20 12h2" />
    <path d="m6.34 17.66-1.41 1.41" />
    <path d="m19.07 4.93-1.41 1.41" />
  </Svg>
)
/** Moon (shown in light mode — tap to go dark). */
export const IconMoon = () => (
  <Svg>
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </Svg>
)
/** Google "G" mark (single-colour, official shape) for the sign-in button. */
export const IconGoogleG = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="#4285f4" aria-hidden="true" focusable="false">
    <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
  </svg>
)
