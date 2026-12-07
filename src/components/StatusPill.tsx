// One pill component for every status label — do not build one-off pills.
// Tones:
//   red — filled red, white text (action/primary: PICK, YOU)
//   red-outline — red text (NEXT, SPRINT)
//   green — completed / earned (DONE)
//   muted-outline — neutral (OPEN)
// Dec 7 P3-10: the gold + fl tones are deleted — zero callers (gold text
// is applied directly via text-gold-text where P1/winner needs it; the
// fl tone admitted in its own comment that no data drives it yet).

import type { ReactNode } from 'react'

export type PillTone = 'red' | 'red-outline' | 'green' | 'muted-outline'

const STYLES: Record<PillTone, string> = {
  red: 'bg-f1red text-on-accent',
  'red-outline': 'border border-f1red-text/60 text-f1red-text',
  green: 'border border-success/40 bg-success/15 text-success',
  'muted-outline': 'border border-line text-muted',
}

export function StatusPill({ tone, children }: { tone: PillTone; children: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 font-numbers text-2xs font-bold uppercase tracking-[0.08em] ${STYLES[tone]}`}>
      {children}
    </span>
  )
}
