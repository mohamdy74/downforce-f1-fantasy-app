// Android hardware-back decision (Arena M-06), pure so it is
// unit-testable. Order: open sheet → weekend detail → sub-screen →
// WebView history → exit. The old order checked WebView history
// before the detail/sub-screens, so after the skip link (or the
// OAuth return) pushed a history entry, back removed the hash
// instead of closing the screen the user was standing in.
export type BackTarget =
  | 'close-sheet'
  | 'close-weekend'
  | 'back-rules'
  | 'back-admin'
  | 'back-results'
  | 'back-profile'
  | 'history-back'
  | 'exit'

export type BackTab =
  | 'home'
  | 'predict'
  | 'standings'
  | 'h2h'
  | 'weekend'
  | 'profile'
  | 'rules'
  | 'admin'
  | 'results'

export function resolveBackAction(args: {
  sheetOpen: boolean
  weekendRaceOpen: boolean
  tab: BackTab
  canGoBack: boolean
}): BackTarget {
  if (args.sheetOpen) return 'close-sheet'
  if (args.weekendRaceOpen) return 'close-weekend'
  if (args.tab === 'rules') return 'back-rules'
  if (args.tab === 'admin') return 'back-admin'
  if (args.tab === 'results') return 'back-results'
  if (args.tab === 'profile') return 'back-profile'
  if (args.canGoBack) return 'history-back'
  return 'exit'
}
