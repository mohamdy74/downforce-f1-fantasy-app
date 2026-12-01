// Per-user avatar colours: every league player gets their own
// letter-circle colour, different from every other player
// ("وخلى كل يوزر لونه مختلف عن غيره"). The colour is deterministic
// per identity key — the same user always has the same colour
// everywhere (header circle, Profile screen, Standings rows, H2H
// cards) — so the key must be STABLE: the signed-in user's Supabase
// id, the demo persona key ('Momo'), or 'local:<custom name>' when
// signed out with a custom name. Never hash the display name itself
// for a signed-in user (a rename would change their colour).
//
// Palette: 10 colours, all with white-letter contrast >= 4.5:1
// (ratios computed 2026-12-01: red 5.74, blue 5.17, green 5.02,
// purple 5.70, orange 5.18, teal 5.47, pink 6.04, indigo 7.90,
// cyan 5.36, amber 7.09).
//
// The 8 demo players are assigned DISTINCT colours explicitly — a
// plain hash collides on this set (djb2 gives Omar/Layla the same
// slot and Momo/Youssef the same slot), and the demo league is the
// one place where all 8 are visible together. The remaining 2 palette
// slots (red, indigo) are RESERVED for the real user: any non-demo
// key hashes over just those two, so the user can never share a
// colour with a demo player in any visible list (with 8 of 10 slots
// taken, a plain 10-way hash would collide 80% of the time). A real
// multi-user league will need a colour column on the profile row,
// assigned on signup from the least-used colour — a hash cannot
// guarantee uniqueness for arbitrary users, and the palette cannot
// grow without colours that are indistinguishable or fail contrast.

export const AVATAR_COLORS = [
  '#c81e1e', // red — reserved for the real user
  '#2563eb', // blue
  '#15803d', // green
  '#7c3aed', // purple
  '#c2410c', // orange
  '#0f766e', // teal
  '#be185d', // pink
  '#4338ca', // indigo — reserved for the real user
  '#0e7490', // cyan
  '#92400e', // amber
] as const

/** Curated distinct colours for the 8 demo players (see above). */
const DEMO_AVATAR_COLORS: Record<string, string> = {
  Momo: '#2563eb',
  Sara: '#0e7490',
  Omar: '#c2410c',
  Layla: '#be185d',
  Karim: '#7c3aed',
  Nour: '#0f766e',
  Youssef: '#15803d',
  Hana: '#92400e',
}

/** The two palette slots reserved for the real user. */
const USER_AVATAR_COLORS = ['#c81e1e', '#4338ca'] as const

/** djb2 — tiny, stable, no dependency. */
function hashKey(key: string): number {
  let h = 5381
  for (let i = 0; i < key.length; i++) {
    h = ((h << 5) + h + key.charCodeAt(i)) >>> 0
  }
  return h
}

/** The avatar fill colour for an identity key. Demo names get their
    curated colour; any other key (the real user) hashes over the two
    reserved slots, so it can never match a demo player. */
export function avatarColorFor(key: string): string {
  const demo = DEMO_AVATAR_COLORS[key]
  if (demo) return demo
  return USER_AVATAR_COLORS[hashKey(key || 'Momo') % USER_AVATAR_COLORS.length]!
}

/** The letter shown in the circle: first character, uppercased
    (a no-op for Arabic letters — 'م' stays 'م'). */
export function avatarLetter(name: string): string {
  const ch = (name ?? '').trim().charAt(0)
  return ch ? ch.toUpperCase() : 'D'
}
