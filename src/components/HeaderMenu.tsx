// Header menu (⋮): one overflow menu in the GP header, next to the user
// chip. It opens via the shared useBottomSheet hook (same sheet as the
// bonus-pick driver picker PickSelect in DriverRow.tsx): fixed sheet,
// drag handle, dialog role, Escape/backdrop close, focus moves in on
// open and back to the trigger on close, body scroll locks while open. Items: Rules (everyone)
// and Admin (visible only to the admin account — a client-side visibility
// convenience only; real admin authorization must be enforced server-side,
// this check hides the entry point and nothing else). Tapping Admin opens
// the Stewards console (all mutations are enforced server-side via RLS &
// security definer RPCs). Account controls stay in Profile — the header never gains a
// settings/account icon.

import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useBottomSheet } from '../lib/useBottomSheet'
import { fetchIsAdmin } from '../lib/admin'
import { t, toggleLang, useLang } from '../lib/i18n'
import type { Theme } from '../lib/theme'
import { BottomSheet } from './BottomSheet'
import { IconChevronRight, IconDotsVertical, IconMoon, IconSettings, IconShield, IconSun, IconUserCircle } from './icons'

/** The league admin's account (the user's primary email). SEC-13:
    client-side visibility ONLY — this hides the Admin entry point
    and nothing else. It must NEVER gate a privileged action: when
    admin features land, authorization is enforced server-side
    (e.g. an `app_metadata` role checked by RLS / an edge function),
    and this constant stays a menu-visibility convenience. */
export const ADMIN_EMAIL = 'mohamdy008@gmail.com'

/* Re-audit P1: Profile was only reachable via the unlabeled
   first-letter circle in the header — it now has a named entry here. */
export function HeaderMenu({ session, theme, onToggleTheme, onRules, onProfile, onAdmin }: { session: Session | null; theme?: Theme; onToggleTheme?: () => void; onRules: () => void; onProfile: () => void; onAdmin?: () => void }) {
  const { open, openSheet, closeSheet, sheetRef, triggerRef } = useBottomSheet()
  const { lang } = useLang()
  const [serverAdmin, setServerAdmin] = useState(false)

  useEffect(() => {
    let alive = true
    const uid = session?.user.id
    if (!uid) {
      setServerAdmin(false)
      return
    }
    void fetchIsAdmin(uid).then((ok) => {
      if (alive) setServerAdmin(ok)
    })
    return () => { alive = false }
  }, [session?.user.id])

  const isAdmin = serverAdmin || session?.user.email === ADMIN_EMAIL

  function close() {
    closeSheet()
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={t('header.menu', lang)}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => { openSheet() }}
        className="press hit-48 icon-btn flex h-9 w-9 shrink-0 items-center justify-center"
      >
        <IconDotsVertical />
      </button>
      {open && (
        <BottomSheet label={t('header.menu', lang)} onClose={close} sheetRef={sheetRef} closeLabel={t('header.closeMenu', lang)} dismissLabel={t('header.closeMenu', lang)}>
            <ul className="space-y-1 px-2 pb-3 pt-1">
              <li>
                <button
                  type="button"
                  onClick={() => { close(); onProfile() }}
                  className="press flex min-h-12 w-full items-center gap-3 rounded-md border border-transparent px-3 text-left"
                >
                  <span className="shrink-0 text-f1red-text" aria-hidden="true"><IconUserCircle /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold text-ink">{t('header.profile', lang)}</span>
                    <span className="block text-xs2 text-muted">{t('header.profileDesc', lang)}</span>
                  </span>
                  <span className="shrink-0 text-muted" aria-hidden="true"><IconChevronRight /></span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => { close(); onRules() }}
                  className="press flex min-h-12 w-full items-center gap-3 rounded-md border border-transparent px-3 text-left"
                >
                  <span className="shrink-0 text-f1red-text" aria-hidden="true"><IconShield /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold text-ink">{t('header.rules', lang)}</span>
                    <span className="block text-xs2 text-muted">{t('header.rulesDesc', lang)}</span>
                  </span>
                  <span className="shrink-0 text-muted" aria-hidden="true"><IconChevronRight /></span>
                </button>
              </li>
              {isAdmin && (
                <li>
                  <button
                    type="button"
                    onClick={() => { close(); onAdmin?.() }}
                    className="press flex min-h-12 w-full items-center gap-3 rounded-md border border-transparent px-3 text-left"
                  >
                    <span className="shrink-0 text-f1red-text" aria-hidden="true"><IconSettings /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-semibold text-ink">{t('header.admin', lang)}</span>
                      <span className="block text-xs2 text-muted">{t('header.adminDesc', lang)}</span>
                    </span>
                    <span className="shrink-0 text-muted" aria-hidden="true"><IconChevronRight /></span>
                  </button>
                </li>
              )}
            </ul>
            <div className="border-t border-line px-4 pb-5 pt-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { toggleLang() }}
                  aria-label={t('header.langLabel', lang)}
                  className="press flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface-raised px-3 text-sm font-bold text-ink"
                >
                  <span className="text-f1red-text" aria-hidden="true">{lang === 'ar' ? 'EN' : 'ع'}</span>
                  <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
                </button>
                {onToggleTheme && theme && (
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    aria-label={theme === 'dark' ? t('header.toLight', lang) : t('header.toDark', lang)}
                    aria-pressed={theme === 'light'}
                    className="press flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface-raised px-3 text-sm font-bold text-ink"
                  >
                    <span className="text-f1red-text" aria-hidden="true">{theme === 'dark' ? <IconSun /> : <IconMoon />}</span>
                    <span>{theme === 'dark' ? (lang === 'ar' ? 'فاتح' : 'Light') : (lang === 'ar' ? 'داكن' : 'Dark')}</span>
                  </button>
                )}
              </div>
            </div>
        </BottomSheet>
      )}
    </>
  )
}
