// One pill component for every status label — do not build one-off pills.
// Tones: gold fill (PICK / SPRINT / DEMO DATA), gold outline (OPEN / YOU),
// green (DONE / earned), red outline (NEXT), muted outline (OPEN),
// purple FL (no data drives it yet — kept for when fastest-lap data exists).

import type { ReactNode } from 'react'

export type PillTone = 'gold' | 'gold-outline' | 'green' | 'red-outline' | 'muted-outline' | 'fl'

const STYLES: Record<PillTone, string> = {
  gold: 'bg-gold text-gold-ink',
  'gold-outline': 'border border-gold/60 text-gold',
  green: 'border border-success/40 bg-success/15 text-success',
  'red-outline': 'border border-f1red-text/60 text-f1red-text',
  'muted-outline': 'border border-line text-muted',
  fl: 'border border-fl/40 bg-fl/15 text-fl',
}

export function StatusPill({ tone, children }: { tone: PillTone; children: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-bold tracking-[0.08em] ${STYLES[tone]}`}>
      {children}
    </span>
  )
}
