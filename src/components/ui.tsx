// Small shared UI primitives (moved out of App.tsx).

import type { ReactNode } from 'react'
import { IconInfo } from './icons'

/** Small red square bullet for info lists. */
export function SquareBullet() {
  return <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-[2px] bg-f1red" aria-hidden="true" />
}

/** Neutral notice / empty state — intentional panel, not a plain box. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="notice flex items-start gap-2 rounded-lg px-3 py-3 text-sm leading-relaxed" role="status">
      <span className="mt-0.5 shrink-0"><IconInfo /></span>
      <span>{children}</span>
    </p>
  )
}

/** Section heading + hairline divider (replaces the kerb inside cards). */
export function SectionHead({ children }: { children: ReactNode }) {
  return (
    <div>
      <h2 className="text-base">{children}</h2>
      <div className="my-3 border-t border-line" aria-hidden="true" />
    </div>
  )
}
