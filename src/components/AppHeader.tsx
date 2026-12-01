// App header (website: logo + wordmark + user chip, kerb strip under
// it). The chip opens Profile. Sticky behaviour is unchanged from
// v0.2.0-14: pins at viewport top 0 with the safe-area inset as its own
// top padding (solid background, so no gap for content to scroll
// through above it). The chip has NO avatar circle (user decision —
// the initial duplicated the name; the name + points + DEMO label are
// all the information kept).
//
// 360px fit (2026-11-28, measured live): the ⋮ menu button made the row
// overflow — wordmark 158px + chip 132px + pill 102px + menu 48px did not
// fit 360px. Fix: wordmark 19px (139px), logo/menu 36px visual (menu keeps
// its 48dp hit area via .hit-48), px-3/gap-2, pill px-2.5, and the chip
// lost its avatar circle. Measured totals: signed-out 353px, signed-in
// 353px (≤ 360). The name truncates at 76px (the points line is 68px)
// so a long name can never push the row over.

import type { Session } from '@supabase/supabase-js'
import { DEMO_USER_POINTS } from '../data/season2027'
import { IconUserCircle } from './icons'
import { HeaderMenu } from './HeaderMenu'

export function UserChip({ displayName, onClick, loading }: { displayName: string | null; onClick: () => void; loading?: boolean }) {
  // The restored session is still loading — hold the pill's place with a
  // quiet skeleton instead of flashing the "Sign in" pill for a beat.
  if (loading && !displayName) {
    return (
      <span aria-hidden="true" className="h-9 w-[100px] shrink-0 animate-pulse rounded-full border border-line bg-surface-raised" />
    )
  }
  // No name to show (signed out, no custom name yet) — the chip is the
  // sign-in entry point. A custom name shows the chip instead (it still
  // opens Profile, where sign-in lives).
  if (!displayName) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="Sign in to your profile"
        className="press tap-target flex shrink-0 items-center gap-2 rounded-full border border-f1red-text/60 px-2.5 text-sm font-bold text-f1red-text"
      >
        <IconUserCircle /> Sign in
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Profile — ${displayName}, ${DEMO_USER_POINTS} demo points`}
      className="press flex min-h-12 shrink-0 items-center gap-2 rounded-full border border-f1red-text/50 bg-f1red/[0.08] py-1.5 pl-3 pr-3 text-left"
    >
      <span className="min-w-0 leading-tight">
        <span className="block max-w-[76px] truncate text-[13px] font-bold text-ink">{displayName}</span>
        <span className="block whitespace-nowrap text-[11px] font-semibold text-f1red-text">{DEMO_USER_POINTS} pts · DEMO</span>
      </span>
    </button>
  )
}

export function AppHeader({ session, sessionLoading, displayName, onProfile, onRules }: { session: Session | null; sessionLoading?: boolean; displayName: string | null; onProfile: () => void; onRules: () => void }) {
  // z-20, not z-10: the header creates a stacking context, and the
  // HeaderMenu sheet lives inside it — so the sheet's z-60 only wins
  // over the fixed bottom nav (z-10) if the header itself sits above
  // the nav. The header and nav never overlap visually (top vs bottom),
  // so this changes nothing on screen except the sheet layering.
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-carbon pt-[env(safe-area-inset-top,0px)]">
      <div className="flex items-center gap-2 px-3 pb-3 pt-3">
        <img src="icon.png" alt="Downforce logo — black D with red speed lines" className="h-9 w-9 shrink-0 rounded-md border border-line bg-surface-raised object-cover" />
        <h1 className="wordmark min-w-0 flex-1 text-[19px] leading-none">
          <span className="text-ink">DOWN</span><span className="text-f1red-text">FORCE</span>
        </h1>
        <UserChip displayName={displayName} onClick={onProfile} loading={sessionLoading} />
        <HeaderMenu session={session} onRules={onRules} />
      </div>
      <div className="kerb-strip" aria-hidden="true" />
    </header>
  )
}
