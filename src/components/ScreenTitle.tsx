// Screen titles — ONE treatment (website page h1: Titillium Web
// Black italic 700 uppercase — no 900 italic face exists).
// The old GP/AT split is deleted.

import type { ReactNode } from 'react'

export function ScreenTitle({ children }: { children: ReactNode }) {
  return <h2 className="title">{children}</h2>
}
