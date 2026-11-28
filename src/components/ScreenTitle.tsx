// Screen titles: GP screens use Title Case (roman), AT screens use
// ALL CAPS (italic) — per direction, spec §4.3.

import type { ReactNode } from 'react'

export function ScreenTitle({ children, direction }: { children: ReactNode; direction: 'gp' | 'at' }) {
  return <h2 className={direction === 'gp' ? 'title-gp' : 'title-at'}>{children}</h2>
}
