// Screen titles — ONE treatment (website page h1: Archivo italic 800
// uppercase). The old GP/AT split is deleted.

import type { ReactNode } from 'react'

export function ScreenTitle({ children }: { children: ReactNode }) {
  return <h2 className="title">{children}</h2>
}
