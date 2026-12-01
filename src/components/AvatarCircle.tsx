// AvatarCircle — one letter in the user's own colour. Used in the
// header (36px, opens Profile), the Profile screen (48px inside the
// ring), Standings rows and the H2H pickers (32px). The colour comes
// from lib/avatar (deterministic per identity key) — the same user
// always has the same colour in every place. White letter on the
// fill passes 4.5:1 for every palette colour.

import { avatarColorFor, avatarLetter } from '../lib/avatar'

export function AvatarCircle({ name, identityKey, size = 'md', className = '' }: {
  /** Display name — the letter comes from its first character. */
  name: string
  /** Stable identity key (user id / demo name / 'local:<name>'). */
  identityKey: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const sizes = {
    sm: 'h-8 w-8 text-sm',
    md: 'h-9 w-9 text-base',
    lg: 'h-12 w-12 text-2xl',
  } as const
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white ${sizes[size]} ${className}`}
      style={{ backgroundColor: avatarColorFor(identityKey) }}
    >
      {avatarLetter(name)}
    </span>
  )
}
