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
import { t, toggleLang, useLang } from '../lib/i18n'

/** Light/dark toggle — sun in dark mode, moon in light mode. */
export function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const { lang } = useLang()
  const toLight = theme === 'dark'
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={toLight ? t('header.toLight', lang) : t('header.toDark', lang)}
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
  const { lang } = useLang()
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
        aria-label={t('header.signInAria', lang)}
        className="press tap-target flex shrink-0 items-center gap-2 rounded-full border border-f1red-text/60 px-2.5 text-sm font-bold text-f1red-text"
      >
        <IconUserCircle /> {t('header.signIn', lang)}
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${t('header.profileAria', lang)} ${displayName}`}
      className="press hit-48 flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
    >
      <AvatarCircle name={displayName} identityKey={identityKey} size="md" />
    </button>
  )
}

/** Compact language switch: ع (switch to Arabic) / EN (switch to English). */
export function LangToggle() {
  const { lang } = useLang()
  return (
    <button
      type="button"
      onClick={() => { toggleLang() }}
      aria-label={t('header.langLabel', lang)}
      className="press hit-48 icon-btn flex h-9 w-9 shrink-0 items-center justify-center text-xs font-extrabold text-ink"
    >
      {t('header.langBadge', lang)}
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
        {/* Brand lockup: transparent DRS-wing D emblem seated directly on the
            header background (enlarged for crisp legibility; subtle shadow in
            light mode keeps the silver blade sharp on cream surfaces). */}
        <div dir="ltr" className="df-ltr flex min-w-0 flex-1 items-center gap-2">
          <img
            src="/splash-mark.png"
            alt=""
            width="48"
            height="25"
            className={`h-[25px] w-[48px] shrink-0 object-contain ${
              theme === 'light' ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.42)]' : ''
            }`}
            aria-hidden="true"
          />
          <p className="min-w-0 truncate font-display text-[18px] font-black italic uppercase leading-none tracking-[0.06em]">
            <span className="text-ink">DOWN</span>
            <span className="text-f1red-text">FORCE</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <UserChip displayName={displayName} identityKey={identityKey} email={session?.user.email ?? null} onClick={onProfile} loading={sessionLoading} />
          <HeaderMenu session={session} theme={theme} onToggleTheme={onToggleTheme} onRules={onRules} onProfile={onProfile} onAdmin={onAdmin} />
        </div>
      </div>
      <div className="kerb-strip" aria-hidden="true" />
    </header>
  )
}
