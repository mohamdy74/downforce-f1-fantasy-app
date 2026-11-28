// Unified GP header (spec §3.5.1, decision D1): white+red DOWNFORCE
// wordmark + gold user chip, on every screen. The chip opens Profile.
// Sticky behaviour is unchanged from v0.2.0-14: pins at viewport top 0
// with the safe-area inset as its own top padding (solid background, so
// no gap for content to scroll through above it).
//
// User chip points (decision D8): the signed-in user's demo persona is
// "Momo" (Mohamed) on the demo leaderboard — the chip shows that player's
// demo points, labelled DEMO. When signed out it is a sign-in affordance.
// ASSUMPTION (flagged in the Phase 3 report): Momo = the user's demo
// persona; correct it if the demo identity should be someone else.

import type { Session } from '@supabase/supabase-js'
import { DEMO_LEADERBOARD } from '../data/season2027'
import { IconUserCircle } from './icons'

/** The signed-in user's demo points (demo leaderboard persona "Momo"). */
export const DEMO_USER_NAME = 'Momo'
export const DEMO_USER_POINTS = DEMO_LEADERBOARD.find((p) => p.name === DEMO_USER_NAME)?.points ?? 0

export function UserChip({ session, onClick }: { session: Session | null; onClick: () => void }) {
  if (!session) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="Sign in to your profile"
        className="press tap-target flex shrink-0 items-center gap-2 rounded-full border border-gold/60 px-3.5 text-sm font-bold text-gold"
      >
        <IconUserCircle /> Sign in
      </button>
    )
  }
  const email = session.user.email ?? ''
  const fullName = (session.user.user_metadata?.full_name as string | undefined) ?? ''
  const firstName = fullName.split(' ')[0] || email.split('@')[0] || 'Driver'
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Profile — ${firstName}, ${DEMO_USER_POINTS} demo points`}
      className="press flex min-h-12 shrink-0 items-center gap-2 rounded-full border border-gold/50 bg-gold/[0.08] py-1.5 pl-1.5 pr-3 text-left"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold text-base font-bold text-gold-ink" aria-hidden="true">
        {firstName.charAt(0).toUpperCase()}
      </span>
      <span className="leading-tight">
        <span className="block text-[13px] font-bold text-ink">{firstName}</span>
        <span className="block text-[11px] font-semibold text-gold">{DEMO_USER_POINTS} pts · DEMO</span>
      </span>
    </button>
  )
}

export function AppHeader({ session, onProfile }: { session: Session | null; onProfile: () => void }) {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-carbon pt-[env(safe-area-inset-top,0px)]">
      <div className="flex items-center gap-3 px-4 pb-3 pt-3">
        <img src="icon.png" alt="Downforce logo — black D with red speed lines" className="h-10 w-10 shrink-0 rounded-xl border border-line bg-surface-raised object-cover" />
        <h1 className="wordmark min-w-0 flex-1 text-[22px] leading-none">
          <span className="text-ink">DOWN</span><span className="text-f1red-text">FORCE</span>
        </h1>
        <UserChip session={session} onClick={onProfile} />
      </div>
    </header>
  )
}
