// Profile — kept exactly as it is (user decision 2026-12-01, after
// screenshots of the current Home + Profile): the YOUR PROFILE card
// (sign-in copy, avatar circle, email, "Signed in with Google",
// Sign out) + the DISPLAY NAME card (current name + Edit). Layout
// and structure are unchanged. Two small updates from the 2026-12-01
// header decision: the avatar circle is now the user's own colour
// (was fixed red — same colour as the header circle), and the points
// line moved here from the header pill, which the avatar circle
// replaced. B-01 (2026-12-07): the demo points line is gone — the
// league is empty until the backend wires it, so the line reads
// "No points yet". Only the website TOKENS are applied
// (backgrounds, borders, buttons, accent colours). Reached from the
// header user chip at the top — never from the bottom nav.

import { useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { DISPLAY_NAME_MAX } from '../lib/displayName'
import { avatarColorFor } from '../lib/avatar'
import { AvatarCircle } from '../components/AvatarCircle'
import { supabaseConfigured } from '../lib/supabase'
import type { UpdateInfo, UpdateStatus } from '../lib/updates'
import { isNativePlatform } from '../lib/updates'
import { Notice } from '../components/ui'
import { AlertBox } from '../components/AlertBox'
import { ScreenTitle } from '../components/ScreenTitle'
import { setLang, t, useLang } from '../lib/i18n'
import { RACES_2027 } from '../data/season2027'
import { getGlobalRemindersChoice, setGlobalRemindersEnabled } from '../lib/notifications'
import { IconChevronLeft, IconGoogleG } from '../components/icons'

export function ProfileTab({ session, sessionLoading, displayName, identityKey, customName, onSaveDisplayName, signingIn, authError, onSignIn, onSignOut, onCancelSignIn, updateInfo, lastUpdateStatus, checkingUpdate, manualUpdateCheckDone, downloadingUpdate, onCheckForUpdates, onDownloadUpdate, onBack }: {
  session: Session | null
  sessionLoading: boolean
  displayName: string
  /** Stable identity key for the avatar colour (same key as the header circle). */
  identityKey: string
  customName: string | null
  onSaveDisplayName: (name: string) => Promise<{ savedToAccount: boolean }>
  signingIn: boolean
  authError: string | null
  onSignIn: () => void
  onSignOut: () => void
  onCancelSignIn: () => void
  updateInfo: UpdateInfo | null
  /** Outcome of the last manual update check (PROD-09) — null when no
      manual check has run yet. */
  lastUpdateStatus: UpdateStatus | null
  checkingUpdate: boolean
  manualUpdateCheckDone: boolean
  downloadingUpdate: boolean
  onCheckForUpdates: () => void
  onDownloadUpdate: () => void
  /** Back to the previous screen (RulesScreen pattern, Dec 7 P3-26). */
  onBack: () => void
}) {
  const email = session?.user?.email ?? null
  /* Display name editing: inline edit mode with Save/Cancel. The input
     starts from the current name; empty (after trimming) is rejected
     inline and the old name stays. */
  const { lang } = useLang()
  const [editingName, setEditingName] = useState(false)
  const [remindersOn, setRemindersOn] = useState(() => getGlobalRemindersChoice() === 'on')
  const [togglingReminders, setTogglingReminders] = useState(false)
  const [remindersNote, setRemindersNote] = useState<string | null>(null)
  const [nameDraft, setNameDraft] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [savingName, setSavingName] = useState(false)
  const [nameNote, setNameNote] = useState<string | null>(null)

  function startEditName() {
    setNameDraft(customName ?? displayName)
    setNameError(null)
    setNameNote(null)
    setEditingName(true)
  }

  async function saveName() {
    const trimmed = nameDraft.trim()
    if (!trimmed) {
      setNameError(t('profile.nameEmpty', lang))
      return
    }
    const name = trimmed.slice(0, DISPLAY_NAME_MAX)
    setSavingName(true)
    const result = await onSaveDisplayName(name)
    setSavingName(false)
    setEditingName(false)
    setNameNote(
      result.savedToAccount
        ? t('profile.savedAccount', lang)
        : session
          ? t('profile.savedDeviceOnly', lang)
          : t('profile.savedDevice', lang),
    )
  }

  const statusRows: [string, string][] = [
    [t('profile.statusSignedIn', lang), session ? `${t('profile.yes', lang)} — ${email}` : t('profile.no', lang)],
    [t('profile.statusSync', lang), supabaseConfigured ? t('profile.connected', lang) : t('profile.notConnected', lang)],
    [t('profile.statusPicks', lang), t('profile.onDeviceOnly', lang)],
    [t('profile.statusSeason', lang), t('profile.seasonValue', lang)],
  ]
  return (
    <div className="space-y-3">
      <div>
        <button
          type="button"
          onClick={onBack}
          aria-label={t('profile.backAria', lang)}
          className="press tap-target btn-quiet flex items-center gap-1 px-3"
        >
          <IconChevronLeft /> {t('profile.back', lang)}
        </button>
      </div>
      <ScreenTitle>{t('profile.title', lang)}</ScreenTitle>
      <section className="carbon-panel p-3.5 text-center">
        {!session && (
          <img src="/icon.png" alt={t('profile.logoAlt', lang)} className="mx-auto h-20 w-20 rounded-2xl border border-line object-cover" />
        )}
        {/* PROD-07 / PROD-03: honest about what sign-in does TODAY.
            It roams the display name only — predictions still stay on
            this device; lock reminders run on this device too. */}
        <p className="mt-1 text-sm2 leading-relaxed text-muted">{t('profile.signInIntro', lang)}</p>
        <div className="my-4 border-t border-line" aria-hidden="true" />
        {!supabaseConfigured ? (
          <>
            <button type="button" disabled className="tap-target btn-quiet w-full cursor-not-allowed px-4">{t('profile.continueGoogleDisabled', lang)}</button>
          </>
        ) : session ? (
          <>
            {/* Avatar circle in the user's own colour (was fixed red):
                same colour as the header circle. The ring matches it. */}
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 bg-surface-raised" style={{ borderColor: avatarColorFor(identityKey) }} aria-hidden="true">
              <AvatarCircle name={displayName} identityKey={identityKey} size="lg" />
            </div>
            <p className="mt-3 text-base font-semibold text-ink">{email}</p>
            <p className="mt-0.5 text-sm text-muted">{t('profile.signedInGoogle', lang)}</p>
            <p className="mt-0.5 text-sm text-muted">{t('profile.noPoints', lang)}</p>
            <button type="button" onClick={onSignOut} className="press tap-target btn-danger-outline mt-4 inline-flex min-h-11 items-center justify-center px-6">{t('profile.signOut', lang)}</button>
          </>
        ) : sessionLoading ? (
          <>
            <button type="button" disabled className="tap-target btn-quiet w-full cursor-not-allowed px-4">{t('profile.checkingSignIn', lang)}</button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="press tap-target btn-white flex w-full items-center justify-center gap-3 px-4"
            >
              <IconGoogleG />
              {signingIn ? t('profile.openingGoogle', lang) : t('profile.continueGoogle', lang)}
            </button>
            {signingIn && (
              <button type="button" onClick={onCancelSignIn} className="press tap-target btn-quiet mt-2 w-full px-4">{t('profile.cancelSignIn', lang)}</button>
            )}
            {authError && (
              <div className="mt-3"><AlertBox role="alert">{t('profile.signInFailed', lang)} {authError}</AlertBox></div>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted">{t('profile.signInRedirect', lang)}</p>
          </>
        )}
      </section>
      <section className="carbon-panel p-3.5" aria-labelledby="display-name-heading">
        <h2 id="display-name-heading" className="text-base">{t('profile.displayName', lang)}</h2>
        <div className="my-3 border-t border-line" aria-hidden="true" />
        {editingName ? (
          <>
            <label className="field-label" htmlFor="display-name-input">{t('profile.nameShownLabel', lang)}</label>
            <input
              id="display-name-input"
              type="text"
              value={nameDraft}
              maxLength={DISPLAY_NAME_MAX}
              autoComplete="off"
              onChange={(e) => {
                setNameDraft(e.target.value)
                setNameError(null)
              }}
              className="field-input mt-2"
              aria-invalid={nameError !== null}
              aria-describedby={nameError ? 'display-name-error display-name-count' : 'display-name-count'}
            />
            {/* QA-04: live character counter — the 25th keystroke used
                to do nothing with no announcement. The counter is
                part of the input's description, so SR users hear the
                limit and their position in it. */}
            <p id="display-name-count" className="mt-2 text-xs leading-relaxed text-muted">
              {nameDraft.length}/{DISPLAY_NAME_MAX} {t('profile.characters', lang)}. {session ? t('profile.savedAccount', lang) : t('profile.savedDevice', lang)}
            </p>
            {nameError && (
              <div className="mt-2"><AlertBox id="display-name-error" role="alert">{nameError}</AlertBox></div>
            )}
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => void saveName()} disabled={savingName} className="press tap-target btn-primary flex-1 px-4">
                {savingName ? t('profile.saving', lang) : t('profile.save', lang)}
              </button>
              <button type="button" onClick={() => setEditingName(false)} disabled={savingName} className="press tap-target btn-quiet flex-1 px-4">
                {t('profile.cancel', lang)}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-base font-bold text-ink">{displayName}</p>
              <button type="button" onClick={startEditName} className="press tap-target btn-quiet shrink-0 px-4">{t('profile.edit', lang)}</button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t('profile.nameShownDesc', lang)}</p>
            {nameNote && <p className="mt-2 text-sm text-muted" role="status">{nameNote}</p>}
          </>
        )}
      </section>
      <section className="carbon-panel p-3.5">
        <h2 className="text-base">{t('profile.accountStatus', lang)}</h2>
        <div className="my-3 border-t border-line" aria-hidden="true" />
        <dl className="divide-y divide-line">
          {statusRows.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0">
              <dt className="shrink-0 text-sm text-muted">{label}</dt>
              <dd className="min-w-0 text-end text-sm font-semibold break-words text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="carbon-panel p-3.5" aria-labelledby="language-heading">
        <h2 id="language-heading" className="text-base">{t('profile.language', lang)}</h2>
        <p className="mt-0.5 text-xs2 text-muted">{t('profile.languageDesc', lang)}</p>
        <div className="mt-3 flex gap-2 rounded-full border border-line bg-surface-raised p-1" role="group" aria-label={t('profile.language', lang)}>
          <button
            type="button"
            onClick={() => setLang('en')}
            aria-pressed={lang === 'en'}
            className={`press min-h-10 flex-1 rounded-full text-sm font-bold transition-colors ${
              lang === 'en' ? 'bg-f1red text-white' : 'text-muted'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLang('ar')}
            aria-pressed={lang === 'ar'}
            className={`press min-h-10 flex-1 rounded-full text-sm font-bold transition-colors ${
              lang === 'ar' ? 'bg-f1red text-white' : 'text-muted'
            }`}
          >
            العربية
          </button>
        </div>
      </section>
      <section className="carbon-panel p-3.5" aria-labelledby="reminders-heading">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 id="reminders-heading" className="text-base">{t('profile.reminders', lang)}</h2>
            <p className="mt-0.5 text-xs2 text-muted">
              {t('profile.remindersDesc', lang)}
            </p>
          </div>
          <button
            type="button"
            dir="ltr"
            role="switch"
            aria-checked={remindersOn}
            aria-label={t('profile.toggleReminders', lang)}
            disabled={togglingReminders}
            onClick={() => {
              void (async () => {
                setTogglingReminders(true)
                setRemindersNote(null)
                const next = !remindersOn
                try {
                  const ok = await setGlobalRemindersEnabled(next, RACES_2027)
                  setRemindersOn(next)
                  if (next && !ok && isNativePlatform()) {
                    setRemindersNote(t('profile.notifNotGranted', lang))
                  } else {
                    setRemindersNote(next ? t('profile.remindersEnabled', lang) : t('profile.remindersCancelled', lang))
                  }
                } finally {
                  setTogglingReminders(false)
                }
              })()
            }}
            className={`press relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors ${
              remindersOn ? 'border-success/60 bg-success' : 'border-line bg-surface-raised'
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${
                remindersOn ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
        {remindersNote && (
          <p className="mt-2 text-xs text-muted" role="status">{remindersNote}</p>
        )}
      </section>
      <section className="carbon-panel p-3.5" aria-labelledby="updates-heading">
        <h2 id="updates-heading" className="text-base">{t('profile.updates', lang)}</h2>
        <div className="my-3 border-t border-line" aria-hidden="true" />
        {/* P3-23: the manual check exists only in the installed app —
            the web build has no updater (checkForUpdate returns
            "check-failed" there), so the button stays hidden on web. */}
        <p className="text-sm leading-relaxed text-muted">{isNativePlatform() ? t('profile.updatesDescNative', lang) : t('profile.updatesDescWeb', lang)}</p>
        {updateInfo?.available ? (
          <>
            <div className="mt-3"><Notice>{t('profile.updateAvailable', lang)} {updateInfo.version}</Notice></div>
            <button type="button" onClick={onDownloadUpdate} disabled={downloadingUpdate} className="press tap-target btn-primary mt-3 w-full px-4">{downloadingUpdate ? t('profile.opening', lang) : t('profile.downloadUpdate', lang)}</button>
          </>
        ) : manualUpdateCheckDone ? (
          /* PROD-09: three states, never "up to date" when no check
             ran. A failed check (web, offline, bad response) says so
             instead of claiming the app is current. */
          lastUpdateStatus === 'up-to-date' ? (
            <p className="mt-3 text-sm text-muted" role="status">{t('profile.upToDate', lang)}</p>
          ) : lastUpdateStatus === 'check-failed' ? (
            <p className="mt-3 text-sm text-muted" role="status">{t('profile.checkFailed', lang)}</p>
          ) : (
            <p className="mt-3 text-sm text-muted" role="status">{t('profile.checkNoResult', lang)}</p>
          )
        ) : null}
        {isNativePlatform() && (
          <button type="button" onClick={onCheckForUpdates} disabled={checkingUpdate} className="press tap-target btn-quiet mt-3 w-full px-4">
            {checkingUpdate ? t('profile.checkingUpdates', lang) : t('profile.checkUpdates', lang)}
          </button>
        )}
      </section>
    </div>
  )
}
