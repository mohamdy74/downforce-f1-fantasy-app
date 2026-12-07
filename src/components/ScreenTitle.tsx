// Screen titles — ONE treatment (website page h1: Exo 2
// Black italic 900 uppercase — true italic face).
// The old GP/AT split is deleted.
// A11Y-02: the screen title IS the page h1 — one per screen.
// (Predict/Weekend's race-name headings were demoted to h2, so the
// outline is h1 → h2 throughout.)

import type { ReactNode } from 'react'

export function ScreenTitle({ children }: { children: ReactNode }) {
  return <h1 className="title">{children}</h1>
}
