// Screen titles — ONE treatment (website page h1: Exo 2
// Black italic 900 uppercase — true italic face).
// The old GP/AT split is deleted.
// A11Y-02: the screen title IS the page h1 — one per screen.
// (Predict/Weekend also render a race-name <h1> in their own files;
// those must be demoted to h2 for a correct outline — flagged, not
// touched here.)

import type { ReactNode } from 'react'

export function ScreenTitle({ children }: { children: ReactNode }) {
  return <h1 className="title">{children}</h1>
}
