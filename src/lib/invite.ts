// League invite code (Arena B-01): a stable per-user code + share.
// No league backend exists yet — the code is derived from the user's
// identity key (the same key as the avatar colour), so it is stable
// per user without any server round-trip. The January backend batch
// wires real leagues; the code format stays the same.
export function inviteCodeFor(identityKey: string): string {
  let hash = 5381
  for (let i = 0; i < identityKey.length; i++) {
    hash = ((hash << 5) + hash + identityKey.charCodeAt(i)) | 0
  }
  const n = Math.abs(hash) % 36 ** 6
  return `DF27-${n.toString(36).toUpperCase().padStart(6, '0')}`
}

export function inviteShareText(code: string): string {
  return `Join my Downforce 2027 league! Invite code: ${code}`
}

/** Share the invite via the OS sheet, else copy to clipboard. */
export async function shareInvite(code: string): Promise<'shared' | 'copied' | 'unavailable'> {
  const text = inviteShareText(code)
  try {
    if (typeof navigator !== 'undefined' && 'share' in navigator && typeof navigator.share === 'function') {
      await navigator.share({ text })
      return 'shared'
    }
  } catch {
    // The user cancelled the share sheet — fall through to copy.
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return 'copied'
    }
  } catch {
    // Clipboard unavailable — nothing left to try.
  }
  return 'unavailable'
}
