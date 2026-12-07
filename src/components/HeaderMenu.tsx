// Header menu (⋮): one overflow menu in the GP header, next to the user
// chip. It opens via the shared useBottomSheet hook (same sheet as the
// bonus-pick driver picker PickSelect in DriverRow.tsx): fixed sheet,
// drag handle, dialog role, Escape/backdrop close, focus moves in on
// open and back to the trigger on close, body scroll locks while open. Items: Rules (everyone)
// and Admin (visible only to the admin account — a client-side visibility
// convenience only; real admin authorization must be enforced server-side,
// this check hides the entry point and nothing else). Admin has no
// functionality yet: tapping it shows a short "coming soon" notice inside
// the sheet. Account controls stay in Profile — the header never gains a
// settings/account icon.

import { useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useBottomSheet } from '../lib/useBottomSheet'
import { Notice } from './ui'
import { IconChevronRight, IconDotsVertical, IconSettings, IconShield, IconUserCircle, IconX } from './icons'

/** The league admin's account (the user's primary email). SEC-13:
    client-side visibility ONLY — this hides the Admin entry point
    and nothing else. It must NEVER gate a privileged action: when
    admin features land, authorization is enforced server-side
    (e.g. an `app_metadata` role checked by RLS / an edge function),
    and this constant stays a menu-visibility convenience. */
export const ADMIN_EMAIL = 'mohamdy008@gmail.com'

/* Re-audit P1: Profile was only reachable via the unlabeled
   first-letter circle in the header — it now has a named entry here. */
export function HeaderMenu({ session, onRules, onProfile }: { session: Session | null; onRules: () => void; onProfile: () => void }) {
  const { open, openSheet, closeSheet, sheetRef, triggerRef } = useBottomSheet()
  const [view, setView] = useState<'menu' | 'admin'>('menu')
  const isAdmin = session?.user.email === ADMIN_EMAIL

  function close() {
    closeSheet()
    setView('menu')
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => { setView('menu'); openSheet() }}
        className="press hit-48 icon-btn flex h-9 w-9 shrink-0 items-center justify-center"
      >
        <IconDotsVertical />
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center">
          <button type="button" aria-label="Close menu" onClick={close} className="absolute inset-0 bg-black/70" />
          <div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            tabIndex={-1}
            className="relative w-full max-w-xl rounded-t-xl border border-line bg-surface-elevated shadow-elevated"
          >
            <div aria-hidden="true" className="mx-auto mt-2 h-1 w-9 rounded-full bg-ink/25" />
            <div className="flex items-center justify-between px-4 pb-1 pt-3">
              <h3 className="text-base">Menu</h3>
              <button type="button" onClick={close} aria-label="Close menu" className="press hit-48 icon-btn flex h-9 w-9 items-center justify-center">
                <IconX />
              </button>
            </div>
            {view === 'menu' ? (
              <ul className="space-y-1 px-2 pb-4 pt-1">
                <li>
                  <button
                    type="button"
                    onClick={() => { close(); onProfile() }}
                    className="press flex min-h-12 w-full items-center gap-3 rounded-md border border-transparent px-3 text-left"
                  >
                    <span className="shrink-0 text-f1red-text" aria-hidden="true"><IconUserCircle /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-semibold text-ink">Profile</span>
                      <span className="block text-xs2 text-muted">Your account &amp; display name</span>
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
                      <span className="block text-base font-semibold text-ink">Rules</span>
                      <span className="block text-xs2 text-muted">How scoring, bonuses and locks work</span>
                    </span>
                    <span className="shrink-0 text-muted" aria-hidden="true"><IconChevronRight /></span>
                  </button>
                </li>
                {isAdmin && (
                  <li>
                    <button
                      type="button"
                      onClick={() => setView('admin')}
                      className="press flex min-h-12 w-full items-center gap-3 rounded-md border border-transparent px-3 text-left"
                    >
                      <span className="shrink-0 text-f1red-text" aria-hidden="true"><IconSettings /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-semibold text-ink">Admin</span>
                        <span className="block text-xs2 text-muted">League controls</span>
                      </span>
                      <span className="shrink-0 text-muted" aria-hidden="true"><IconChevronRight /></span>
                    </button>
                  </li>
                )}
              </ul>
            ) : (
              <div className="space-y-3 px-4 pb-5 pt-1">
                <Notice>Admin — coming soon</Notice>
                <p className="text-sm2 leading-relaxed text-muted">
                  League controls (results, scores and members) will live here. Nothing to manage yet.
                </p>
                <button type="button" onClick={close} className="press tap-target btn-quiet w-full px-4">Got it</button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
