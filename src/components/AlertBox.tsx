// Shared alert box (Dec 7 P3-15 + P3-9): the Predict save error and
// the Profile sign-in/name errors were three hand-built boxes with
// different radii (rounded-lg vs rounded-md) and padding (p-3 vs
// py-2) for the same job. One component, one radius (rounded-md —
// the 6px panel radius), one padding. The red left border is the
// error signal. Colours stay the existing danger tokens
// (--color-danger), not f1red-text — they are different values.
// `role`/`id` pass through: the callers announce errors with
// role="alert", and the name error's id is referenced by the input's
// aria-describedby.

import type { ReactNode } from 'react'

export function AlertBox({ children, role, id }: { children: ReactNode; role?: 'alert'; id?: string }) {
  return (
    <p id={id} role={role} className="rounded-md border border-danger/40 border-l-4 border-l-danger bg-danger/10 px-3 py-2 text-sm leading-relaxed text-danger">
      {children}
    </p>
  )
}
