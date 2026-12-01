// One pill component for every status label — do not build one-off pills.
// Tones (website: gold is P1/winner ONLY — it is never a generic accent):
//   red — filled red, white text (action/primary: PICK, YOU)
//   red-outline — red text (NEXT, SPRINT)
//   green — completed / earned (DONE)
//   muted-outline — neutral (OPEN)
//   gold — filled gold, dark text (P1/winner ONLY)
//   fl — purple (fastest lap; no data drives it yet — kept for when it exists)

import type { ReactNode } from 'react'

export type PillTone = 'red' | 'red-outline' | 'green' | 'muted-outline' | 'gold' | 'fl'

const STYLES: Record<PillTone, string> = {
  red: 'bg-f1red text-on-accent',
  'red-outline': 'border border-f1red-text/60 text-f1red-text',
  green: 'border border-success/40 bg-success/15 text-success',
  'muted-outline': 'border border-line text-muted',
  gold: 'bg-gold text-gold-ink',
  fl: 'border border-fl/40 bg-fl/15 text-fl',
}

export function StatusPill({ tone, children }: { tone: PillTone; children: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-bold tracking-[0.08em] ${STYLES[tone]}`}>
      {children}
    </span>
  )
}
