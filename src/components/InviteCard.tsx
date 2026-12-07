// InviteCard (Arena B-01): the "No league yet" empty state's way
// in — the user's league invite code with Share / Copy.
import { useState } from 'react'
import { inviteCodeFor, shareInvite } from '../lib/invite'

interface InviteCardProps {
  identityKey: string
}

export function InviteCard({ identityKey }: InviteCardProps) {
  const code = inviteCodeFor(identityKey)
  const [copied, setCopied] = useState(false)
  const [shared, setShared] = useState(false)

  async function onShare() {
    const result = await shareInvite(code)
    if (result === 'shared') {
      setShared(true)
      setTimeout(() => setShared(false), 2000)
    } else if (result === 'copied') {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard unavailable — the code is still visible to type out.
    }
  }

  return (
    <div className="carbon-panel invite-card">
      <p className="invite-label">Invite friends with your league code</p>
      <p className="invite-code" aria-label={`Invite code ${code.split('').join(' ')}`}>
        {code}
      </p>
      <div className="invite-actions">
        <button type="button" className="btn-primary" onClick={onShare}>
          {shared ? 'Shared ✓' : 'Share invite'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCopy}>
          {copied ? 'Copied ✓' : 'Copy code'}
        </button>
      </div>
      <p className="invite-note">
        Friends join with this code once leagues open — the standings and 1v1 fill up as soon as
        anyone joins.
      </p>
    </div>
  )
}
