// App header (website: logo + wordmark + user chip, kerb strip under
// it). The chip opens Profile. Sticky behaviour is unchanged from
// v0.2.0-14: pins at viewport top 0 with the safe-area inset as its own
// top padding (solid background, so no gap for content to scroll
// through above it).
//
// HEADER LAYOUT (user decision 2026-12-01, logo removed 2026-12-07):
// wordmark only ("DOWNFORCE"), then the first-letter avatar circle
// (M — the profile entry point, in the user's own colour), then the
// light-mode toggle (sun in dark, moon in light), then the ⋮ menu.
// The old name+points pill is GONE — the pill + circle + toggle +
// menu could not fit 360px together; the points moved to the Profile
// screen (and are also on the Standings YOU row). Signed out, the
// circle is replaced by the "Sign in" pill. The logo mark was removed
// from the header on the user's order (2026-12-07: first the wordmark
// was removed by mistake, then he said "رجع كلمة داونفورس وشيل اللوجو
// من الهيدر خالص فقط" — wordmark back, logo gone entirely). The
// wordmark is flex-1 min-w-0 WITH truncate — at 360dp and at Android
// text zoom 1.3 it ellipsises instead of painting over the Sign-in
// pill (Dec 7 audit P1-1: +13px overlap at 1.3x, +8px at 360dp).

import type { Session } from '@supabase/supabase-js'
import type { Theme } from '../lib/theme'
import { AvatarCircle } from './AvatarCircle'
import { IconMoon, IconSun, IconUserCircle } from './icons'
import { HeaderMenu } from './HeaderMenu'

/** Light/dark toggle — sun in dark mode, moon in light mode. */
export function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const toLight = theme === 'dark'
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={toLight ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={!toLight}
      className="press hit-48 icon-btn flex h-9 w-9 shrink-0 items-center justify-center"
    >
      {toLight ? <IconSun /> : <IconMoon />}
    </button>
  )
}

export function UserChip({ displayName, identityKey, onClick, loading }: {
  displayName: string | null
  /** Stable identity key for the avatar colour (user id / demo key). */
  identityKey: string
  /** Signed-in email (kept optional for callers; avatar uses displayName
      so Header, Profile, Standings and 1v1 always match). */
  email?: string | null
  onClick: () => void
  loading?: boolean
}) {
  // The restored session is still loading — hold the circle's place
  // with a quiet skeleton instead of flashing the "Sign in" pill.
  if (loading && !displayName) {
    return (
      <span aria-hidden="true" className="skel h-9 w-9 shrink-0 rounded-full border border-line" />
    )
  }
  // No name to show (signed out, no custom name yet) — the chip is the
  // sign-in entry point. A custom name shows the circle instead (it
  // still opens Profile, where sign-in lives).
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
      aria-label={`Profile — ${displayName}`}
      className="press hit-48 flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
    >
      <AvatarCircle name={displayName} identityKey={identityKey} size="md" />
    </button>
  )
}

export function AppHeader({ session, sessionLoading, displayName, identityKey, theme, onToggleTheme, onProfile, onRules, onAdmin }: {
  session: Session | null
  sessionLoading?: boolean
  displayName: string | null
  identityKey: string
  theme: Theme
  onToggleTheme: () => void
  onProfile: () => void
  onRules: () => void
  onAdmin?: () => void
}) {
  // z-20, not z-10: the header creates a stacking context, and the
  // HeaderMenu sheet lives inside it — so the sheet's z-60 only wins
  // over the fixed bottom nav (z-10) if the header itself sits above
  // the nav. The header and nav never overlap visually (top vs bottom),
  // so this changes nothing on screen except the sheet layering.
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-carbon pt-[env(safe-area-inset-top,0px)]">
      <div className="flex items-center gap-2 px-3 pb-3 pt-3">
        {/* Brand lockup: new DRS-wing D emblem (dark carbon badge keeps both
            red blades and silver wing crisp in light and dark themes) paired
            with italicized motorsport display typography. */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="flex h-8 w-10 shrink-0 items-center justify-center rounded-lg border border-black/15 bg-[#121016] px-1 shadow-sm dark:border-white/10">
            <img
              src="/splash-mark.png"
              alt=""
              width="34"
              height="18"
              className="h-[18px] w-[34px] object-contain"
              aria-hidden="true"
            />
          </span>
          <p className="min-w-0 truncate font-display text-[17px] font-black italic uppercase leading-none tracking-[0.07em]">
            <span className="text-ink">DOWN</span>
            <span className="text-f1red-text">FORCE</span>
          </p>
        </div>
        <UserChip displayName={displayName} identityKey={identityKey} email={session?.user.email ?? null} onClick={onProfile} loading={sessionLoading} />
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        <HeaderMenu session={session} onRules={onRules} onProfile={onProfile} onAdmin={onAdmin} />
      </div>
      <div className="kerb-strip" aria-hidden="true" />
    </header>
  )
}
