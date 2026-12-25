// Lightweight EN/AR i18n + RTL engine for DOWNFORCE.
// Priority: saved user choice in localStorage -> phone/browser default locale
// (navigator.languages / navigator.language starting with 'ar') -> 'en'.
// Mirrors the theme store pattern (useSyncExternalStore) so every screen
// updates instantly with zero React Context wrapper overhead.
//
// Smart localization rule:
// - Brand (DOWNFORCE), driver names/codes/numbers (Charles Leclerc, LEC, #16),
//   team names (Ferrari, McLaren, ...), racing codes (R1..R24, P1..P10, Q3,
//   FL, DNF, S1..S3, DRS, JSON) stay strictly English & LTR-isolated.
// - UI chrome, labels, headings, filters, statuses, buttons, rules, empty
//   states, dates, and race titles render in native Arabic when lang === 'ar'
//   and native English when lang === 'en'.

import { useSyncExternalStore } from 'react'
import type { Race2027 } from '../data/season2027'

export type Lang = 'en' | 'ar'

export const LANG_STORAGE_KEY = 'downforce:lang'

const listeners = new Set<() => void>()

function detectDeviceLang(): Lang {
  if (typeof navigator === 'undefined') return 'en'
  const list = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : [navigator.language]
  for (const raw of list) {
    if (typeof raw === 'string' && raw.toLowerCase().startsWith('ar')) {
      return 'ar'
    }
  }
  return 'en'
}

export function loadLang(): Lang {
  try {
    const stored = localStorage.getItem(LANG_STORAGE_KEY)
    if (stored === 'ar' || stored === 'en') return stored
  } catch {
    // storage unavailable — fall back to device locale
  }
  return detectDeviceLang()
}

export function applyLang(lang: Lang): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.lang = lang
  root.dir = lang === 'ar' ? 'rtl' : 'ltr'
}

let currentLang: Lang = typeof window === 'undefined' ? 'en' : loadLang()
if (typeof document !== 'undefined') {
  applyLang(currentLang)
}

export function getLang(): Lang {
  return currentLang
}

export function setLang(next: Lang): void {
  if (next === currentLang) return
  currentLang = next
  try {
    localStorage.setItem(LANG_STORAGE_KEY, next)
  } catch {
    // ignore storage errors
  }
  applyLang(next)
  for (const cb of listeners) cb()
}

export function toggleLang(): Lang {
  const next: Lang = currentLang === 'ar' ? 'en' : 'ar'
  setLang(next)
  return next
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => { listeners.delete(cb) }
}

/** Reactive hook — returns current language and direction. */
export function useLang(): { lang: Lang; dir: 'ltr' | 'rtl'; isAr: boolean } {
  const lang = useSyncExternalStore(subscribe, getLang, () => 'en' as Lang)
  return { lang, dir: lang === 'ar' ? 'rtl' : 'ltr', isAr: lang === 'ar' }
}

/** Native Arabic names for all 24 rounds of the 2027 season.
 *  Keep technical codes (R1..R24, SPRINT) untouched. */
const RACE_AR: Record<number, { gp: string; short: string; circuit: string; country: string }> = {
  1: { gp: 'جائزة البحرين الكبرى', short: 'البحرين', circuit: 'الصخير', country: 'البحرين' },
  2: { gp: 'جائزة السعودية الكبرى', short: 'السعودية', circuit: 'جدة', country: 'السعودية' },
  3: { gp: 'جائزة أستراليا الكبرى', short: 'أستراليا', circuit: 'ملبورن', country: 'أستراليا' },
  4: { gp: 'جائزة اليابان الكبرى', short: 'اليابان', circuit: 'سوزوكا', country: 'اليابان' },
  5: { gp: 'جائزة الصين الكبرى', short: 'الصين', circuit: 'شنغهاي', country: 'الصين' },
  6: { gp: 'جائزة ميامي الكبرى', short: 'ميامي', circuit: 'ميامي', country: 'أمريكا' },
  7: { gp: 'جائزة كندا الكبرى', short: 'كندا', circuit: 'مونتريال', country: 'كندا' },
  8: { gp: 'جائزة موناكو الكبرى', short: 'موناكو', circuit: 'موناكو', country: 'موناكو' },
  9: { gp: 'جائزة البرتغال الكبرى', short: 'البرتغال', circuit: 'بورتيماو', country: 'البرتغال' },
  10: { gp: 'جائزة بريطانيا الكبرى', short: 'بريطانيا', circuit: 'سيلفرستون', country: 'المملكة المتحدة' },
  11: { gp: 'جائزة النمسا الكبرى', short: 'النمسا', circuit: 'سبيلبرغ', country: 'النمسا' },
  12: { gp: 'جائزة بلجيكا الكبرى', short: 'بلجيكا', circuit: 'سبا-فرانكورشان', country: 'بلجيكا' },
  13: { gp: 'جائزة المجر الكبرى', short: 'المجر', circuit: 'بودابست', country: 'المجر' },
  14: { gp: 'جائزة إيطاليا الكبرى', short: 'إيطاليا', circuit: 'مونزا', country: 'إيطاليا' },
  15: { gp: 'جائزة إسبانيا الكبرى', short: 'إسبانيا', circuit: 'مدريد', country: 'إسبانيا' },
  16: { gp: 'جائزة أذربيجان الكبرى', short: 'أذربيجان', circuit: 'باكو', country: 'أذربيجان' },
  17: { gp: 'جائزة تركيا الكبرى', short: 'تركيا', circuit: 'إسطنبول', country: 'تركيا' },
  18: { gp: 'جائزة سنغافورة الكبرى', short: 'سنغافورة', circuit: 'سنغافورة', country: 'سنغافورة' },
  19: { gp: 'جائزة أمريكا الكبرى', short: 'أمريكا', circuit: 'أوستن', country: 'أمريكا' },
  20: { gp: 'جائزة المكسيك الكبرى', short: 'المكسيك', circuit: 'مكسيكو سيتي', country: 'المكسيك' },
  21: { gp: 'جائزة ساو باولو الكبرى', short: 'ساو باولو', circuit: 'ساو باولو', country: 'البرازيل' },
  22: { gp: 'جائزة لاس فيغاس الكبرى', short: 'لاس فيغاس', circuit: 'لاس فيغاس', country: 'أمريكا' },
  23: { gp: 'جائزة قطر الكبرى', short: 'قطر', circuit: 'لوسيل', country: 'قطر' },
  24: { gp: 'جائزة أبوظبي الكبرى', short: 'أبوظبي', circuit: 'مرسى ياس', country: 'الإمارات' },
}

export function fmtRaceGp(race: Pick<Race2027, 'round' | 'gp'>, lang: Lang = currentLang): string {
  return lang === 'ar' ? (RACE_AR[race.round]?.gp ?? race.gp) : race.gp
}

export function fmtRaceShort(race: Pick<Race2027, 'round' | 'shortName'>, lang: Lang = currentLang): string {
  return lang === 'ar' ? (RACE_AR[race.round]?.short ?? race.shortName) : `${race.shortName} GP`
}

export function fmtCircuit(race: Pick<Race2027, 'round' | 'circuit'>, lang: Lang = currentLang): string {
  return lang === 'ar' ? (RACE_AR[race.round]?.circuit ?? race.circuit) : race.circuit
}

export function fmtCountry(race: Pick<Race2027, 'round' | 'country'>, lang: Lang = currentLang): string {
  return lang === 'ar' ? (RACE_AR[race.round]?.country ?? race.country) : race.country
}

/** Date locale uses Western Latin digits in Arabic (ar-EG-u-nu-latn) so dates
 *  align cleanly with R1, P1, 2027, and countdown timers. */
function dateLocale(lang: Lang): string {
  return lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB'
}

export function fmtDayLocale(isoDate: string, lang: Lang = currentLang): string {
  const d = new Date(`${isoDate}T12:00:00Z`)
  return d.toLocaleDateString(dateLocale(lang), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
}

export function fmtDateLocale(isoDate: string, lang: Lang = currentLang): string {
  const d = new Date(`${isoDate}T12:00:00Z`)
  return d.toLocaleDateString(dateLocale(lang), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function fmtLockDayLocale(ts: number, lang: Lang = currentLang): string {
  return new Date(ts).toLocaleDateString(dateLocale(lang), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'Africa/Cairo',
  })
}

export function fmtWeekdayLocale(isoDate: string, lang: Lang = currentLang): string {
  const d = new Date(`${isoDate}T12:00:00Z`)
  return d.toLocaleDateString(dateLocale(lang), { weekday: 'short', timeZone: 'UTC' })
}

export function fmtWeekendRange(startIso: string, endIso: string, lang: Lang = currentLang): string {
  const s = new Date(`${startIso}T12:00:00Z`)
  const e = new Date(`${endIso}T12:00:00Z`)
  const loc = dateLocale(lang)
  const wd = (d: Date) => d.toLocaleDateString(loc, { weekday: 'short', timeZone: 'UTC' })
  const mo = (d: Date) => d.toLocaleDateString(loc, { month: 'short', timeZone: 'UTC' })
  const startPart = s.getUTCMonth() === e.getUTCMonth()
    ? `${wd(s)} ${s.getUTCDate()}`
    : `${wd(s)} ${s.getUTCDate()} ${mo(s)}`
  return `${startPart} – ${wd(e)} ${e.getUTCDate()} ${mo(e)} ${e.getUTCFullYear()}`
}

const SESSION_NAMES_AR: Record<string, string> = {
  'Practice 1': 'التجارب الأولى',
  'Practice 2': 'التجارب الثانية',
  'Practice 3': 'التجارب الثالثة',
  'Sprint Qualifying': 'تصفيات السبرينت',
  'Sprint Pole': 'بول السبرينت',
  'Sprint Race': 'سباق السبرينت',
  'Sprint': 'السبرينت',
  'Quali Pole': 'بول التصفيات',
  'Qualifying': 'التأهيل (التصفيات)',
  'Grand Prix': 'السباق الرئيسي',
}

export function fmtSessionName(name: string, lang: Lang = currentLang): string {
  return lang === 'ar' ? (SESSION_NAMES_AR[name] ?? name) : name
}

const MESSAGES = {
  // Navigation
  'nav.home': { en: 'Paddock', ar: 'البادوك' },
  'nav.predict': { en: 'Predict', ar: 'توقّع' },
  'nav.standings': { en: 'Standings', ar: 'الترتيب' },
  'nav.h2h': { en: '1v1', ar: '1 ضد 1' },
  'nav.weekend': { en: 'Weekend', ar: 'الجولة' },
  'nav.sections': { en: 'Sections', ar: 'الأقسام' },

  // Shared
  'common.back': { en: 'Back', ar: 'رجوع' },
  'common.save': { en: 'Save', ar: 'حفظ' },
  'common.cancel': { en: 'Cancel', ar: 'إلغاء' },
  'common.edit': { en: 'Edit', ar: 'تعديل' },
  'common.undo': { en: 'Undo', ar: 'تراجع' },
  'common.dismiss': { en: 'Dismiss', ar: 'إغلاق' },
  'common.you': { en: 'YOU', ar: 'أنت' },
  'common.next': { en: 'NEXT', ar: 'القادم' },
  'common.sprint': { en: 'SPRINT', ar: 'سبرينت' },
  'common.completed': { en: 'COMPLETED', ar: 'مكتمل' },
  'common.upcoming': { en: 'Upcoming', ar: 'القادمة' },
  'common.allRounds': { en: 'All Rounds', ar: 'كل الجولات' },
  'common.locked': { en: 'Locked', ar: 'مغلق' },
  'common.open': { en: 'OPEN', ar: 'مفتوح' },
  'common.done': { en: 'DONE', ar: 'منتهي' },
  'common.saved': { en: 'SAVED', ar: 'محفوظ' },
  'common.pick': { en: 'PICK', ar: 'توقع' },
  'common.closingSoon': { en: 'Closing soon', ar: 'يقفل قريبًا' },
  'common.trackOpen': { en: 'Track open', ar: 'التوقع مفتوح' },
  'common.pts': { en: 'pts', ar: 'نقطة' },
  'common.rules': { en: 'Rules', ar: 'القواعد' },
  'common.share': { en: 'Share', ar: 'مشاركة' },

  // Header & Menu
  'header.menu': { en: 'Menu', ar: 'القائمة' },
  'header.closeMenu': { en: 'Close menu', ar: 'إغلاق القائمة' },
  'header.profile': { en: 'Profile', ar: 'الحساب' },
  'header.profileDesc': { en: 'Your account & display name', ar: 'حسابك واسم العرض' },
  'header.rules': { en: 'Rules', ar: 'القواعد' },
  'header.rulesDesc': { en: 'How scoring, bonuses and locks work', ar: 'النقاط والمكافآت ومواعيد القفل' },
  'header.admin': { en: 'Admin', ar: 'الأدمن' },
  'header.adminDesc': { en: 'League controls', ar: 'إدارة الدوري' },
  'header.langLabel': { en: 'Switch to Arabic', ar: 'التبديل إلى الإنجليزية' },
  'header.langBadge': { en: 'ع', ar: 'EN' },

  // Profile & Settings
  'profile.title': { en: 'Profile', ar: 'الحساب' },
  'profile.back': { en: 'Back', ar: 'رجوع' },
  'profile.language': { en: 'Language', ar: 'اللغة' },
  'profile.languageDesc': { en: 'Auto-detected from your phone on first launch.', ar: 'بتتحدد تلقائيًا من لغة موبايلك عند أول فتح.' },
  'profile.displayName': { en: 'Display name', ar: 'اسم العرض' },
  'profile.edit': { en: 'Edit', ar: 'تعديل' },
  'profile.save': { en: 'Save', ar: 'حفظ' },
  'profile.cancel': { en: 'Cancel', ar: 'إلغاء' },
  'profile.signOut': { en: 'Sign out', ar: 'تسجيل الخروج' },
  'profile.accountStatus': { en: 'Account status', ar: 'حالة الحساب' },
  'profile.reminders': { en: 'Race reminders', ar: 'تذكيرات السباقات' },
  'profile.remindersDesc': { en: 'Auto-syncs upcoming 3 rounds · cancels once picks are saved.', ar: 'بتتظبط تلقائيًا لأقرب 3 جولات، وبتتلغي أول ما تحفظ توقعاتك.' },
  'profile.updates': { en: 'App updates', ar: 'تحديثات التطبيق' },

  // Prompts
  'reminders.title': { en: 'Turn on race reminders?', ar: 'تفعيل تذكيرات السباقات؟' },
  'reminders.body': {
    en: 'Get automatic native alerts before Qualifying, Sprint, and Grand Prix lock — only for your upcoming 3 rounds, and cancelled automatically once you save your picks.',
    ar: 'استقبل تنبيهات تلقائية قبل قفل التصفيات والسبرينت والسباق لأقرب 3 جولات فقط، وبتتلغي تلقائيًا أول ما تحفظ توقعاتك.',
  },
  'reminders.enable': { en: 'Enable reminders', ar: 'تفعيل التذكيرات' },
  'reminders.enabling': { en: 'Enabling…', ar: 'جارٍ التفعيل…' },
  'reminders.later': { en: 'Not now', ar: 'مش دلوقتي' },
  'update.now': { en: 'Update now', ar: 'تحديث الآن' },
  'update.later': { en: 'Later', ar: 'لاحقًا' },
  'update.retry': { en: 'Retry update', ar: 'إعادة المحاولة' },
  'update.ready': {
    en: 'A newer version is ready. Download and install it directly without leaving the app.',
    ar: 'فيه نسخة أحدث جاهزة. نزّلها وثبّتها مباشرةً من جوه التطبيق.',
  },

  // Home (Paddock)
  'home.seasonComplete': { en: 'Season complete', ar: 'انتهى الموسم' },
  'home.seasonCompleteMsg': { en: 'The 2027 season is complete — see you in 2028.', ar: 'انتهى موسم 2027 — نتقابل في 2028.' },
  'home.nextRace': { en: 'Next race', ar: 'السباق القادم' },
  'home.raceDay': { en: 'RACE DAY', ar: 'يوم السباق' },
  'home.days': { en: 'Days', ar: 'يوم' },
  'home.hrs': { en: 'Hrs', ar: 'ساعة' },
  'home.min': { en: 'Min', ar: 'دقيقة' },
  'home.sec': { en: 'Sec', ar: 'ثانية' },
  'home.makePredictions': { en: 'Make Predictions', ar: 'سجّل توقعاتك' },
  'home.seasonProgress': { en: 'Season progress', ar: 'تقدم الموسم' },
  'home.races': { en: 'races', ar: 'سباق' },
  'home.weekendSessions': { en: 'Weekend sessions', ar: 'حصص الجولة' },
  'home.sessionsHint': { en: 'Tap a session to make its pick; finished sessions open Results.', ar: 'اضغط على أي حصة لتوقعها، والحصص المنتهية بتفتح النتائج.' },
  'home.resultsLink': { en: 'Results · completed rounds', ar: 'النتائج · الجولات المكتملة' },
  'home.seeRules': { en: 'See the full rules', ar: 'شوف القواعد كاملة' },

  // Checklist
  'checklist.title': { en: 'Weekend checklist', ar: 'قائمة توقعات الجولة' },
  'checklist.pole': { en: 'Pole Position', ar: 'الـ Pole' },
  'checklist.top10': { en: 'Top 10 Finish', ar: 'أول 10 مراكز' },
  'checklist.fl': { en: 'Fastest Lap', ar: 'أسرع لفة' },
  'checklist.dnf': { en: 'DNF Pick', ar: 'توقع DNF' },
  'checklist.sprintPole': { en: 'Sprint Pole', ar: 'بول السبرينت' },
  'checklist.sprintTop8': { en: 'Sprint Top 8', ar: 'أول 8 في السبرينت' },
  'checklist.notPicked': { en: 'Not picked', ar: 'لم يُختر' },
  'checklist.maxPts': { en: 'PTS MAX', ar: 'أقصى نقاط' },
  'checklist.howScoring': { en: 'How scoring works', ar: 'إزاي النقاط بتتحسب' },

  // Predict
  'predict.title': { en: 'Predict', ar: 'توقع' },
  'predict.round': { en: 'Round', ar: 'الجولة' },
  'predict.grandPrix': { en: 'Grand Prix', ar: 'السباق الرئيسي' },
  'predict.sprint': { en: 'Sprint', ar: 'السبرينت' },
  'predict.pole': { en: 'Pole', ar: 'البول' },
  'predict.top10': { en: 'Top 10', ar: 'أول 10' },
  'predict.bonuses': { en: 'Bonuses', ar: 'البونص' },
  'predict.sprintPole': { en: 'Sprint Pole', ar: 'بول السبرينت' },
  'predict.sprint8': { en: 'Sprint 8', ar: 'سبرينت 8' },
  'predict.saved': { en: 'Saved', ar: 'محفوظ' },
  'predict.unsaved': { en: 'Unsaved', ar: 'غير محفوظ' },
  'predict.pick': { en: 'Pick', ar: 'اختر' },
  'predict.whoTakesPole': { en: 'Who takes pole?', ar: 'مين هياخد الـ Pole؟' },
  'predict.whoTakesSprintPole': { en: 'Who takes sprint pole?', ar: 'مين هياخد بول السبرينت؟' },
  'predict.q3Winner': { en: 'Q3 winner', ar: 'متصدر Q3' },
  'predict.sqWinner': { en: 'Sprint qualifying winner', ar: 'متصدر تصفيات السبرينت' },
  'predict.poleHint': {
    en: 'Save Pole before qualifying — your Top 10 and Bonuses stay separate.',
    ar: 'احفظ الـ Pole قبل التصفيات — توقعات Top 10 والبونص منفصلة.',
  },
  'predict.poleLockedHint': {
    en: 'Pole picks are locked — qualifying has started.',
    ar: 'توقع الـ Pole اتقفل — التصفيات بدأ.',
  },
  'predict.sprintPoleHint': {
    en: 'Save Sprint Pole before sprint qualifying — your Top 8 stays separate.',
    ar: 'احفظ بول السبرينت قبل التصفيات — توقعات أول 8 منفصلة.',
  },
  'predict.sprintPoleLockedHint': {
    en: 'Sprint pole picks are locked — sprint qualifying has started.',
    ar: 'توقع بول السبرينت اتقفل — تصفيات السبرينت بدأ.',
  },
  'predict.yourTop10': { en: 'Your Top 10', ar: 'توقعك لأول 10' },
  'predict.top10Hint': { en: 'Tap a slot to auto-fill · tap P# badges to swap', ar: 'اضغط على أي خانة للاختيار السريع · اضغط على P# للتبديل' },
  'predict.sprintTop8': { en: 'Sprint Top 8', ar: 'أول 8 في السبرينت' },
  'predict.fastestLap': { en: 'Fastest lap', ar: 'أسرع لفة' },
  'predict.flDriver': { en: 'Fastest lap driver', ar: 'سائق أسرع لفة' },
  'predict.dnfCall': { en: 'DNF call', ar: 'توقع DNF' },
  'predict.dnfDriver': { en: 'DNF pick (will not finish)', ar: 'السائق المتوقع انسحابه (DNF)' },
  'predict.dnfExclusion': { en: "Cadillac and Aston Martin drivers can't be picked for DNF.", ar: 'سائقو Cadillac و Aston Martin مستبعدون من اختيار DNF.' },
  'predict.repeat': { en: 'Repeat', ar: 'كرّر' },
  'predict.poleSaved': { en: 'Pole saved ✓', ar: 'تم حفظ البول ✓' },
  'predict.savePole': { en: 'Save pole', ar: 'احفظ البول' },
  'predict.poleLocked': { en: 'Pole locked', ar: 'البول مغلق' },
  'predict.savedSeparate10': { en: 'Saved separately from Top 10', ar: 'محفوظ منفصل عن أول 10' },
  'predict.savedSeparate8': { en: 'Saved separately from Top 8', ar: 'محفوظ منفصل عن أول 8' },
  'predict.pickDriverFirst': { en: 'Pick a driver first', ar: 'اختر سائقًا أولًا' },
  'predict.saveTop10': { en: 'Save Top 10', ar: 'احفظ أول 10' },
  'predict.top10Saved': { en: 'Top 10 saved ✓', ar: 'تم حفظ أول 10 ✓' },
  'predict.saveBonuses': { en: 'Save bonuses', ar: 'احفظ البونص' },
  'predict.bonusesSaved': { en: 'Bonuses saved ✓', ar: 'تم حفظ البونص ✓' },
  'predict.saveSprintPole': { en: 'Save sprint pole', ar: 'احفظ بول السبرينت' },
  'predict.sprintPoleSaved': { en: 'Sprint pole saved ✓', ar: 'تم حفظ بول السبرينت ✓' },
  'predict.sprintPoleLocked': { en: 'Sprint pole locked', ar: 'بول السبرينت مغلق' },
  'predict.saveSprint8': { en: 'Save Sprint 8', ar: 'احفظ سبرينت 8' },
  'predict.sprint8Saved': { en: 'Sprint 8 saved ✓', ar: 'تم حفظ سبرينت 8 ✓' },
  'predict.sprintLocked': { en: 'Sprint locked', ar: 'السبرينت مغلق' },
  'predict.picksLocked': { en: 'Picks locked', ar: 'التوقعات مغلقة' },
  'predict.savedOnDevice': { en: 'Saved on device', ar: 'محفوظ على جهازك' },
  'predict.raceStarted': { en: 'Race has started', ar: 'بدأ السباق' },
  'predict.qualiStarted': { en: 'Qualifying has started', ar: 'بدأت التصفيات' },
  'predict.sprintStarted': { en: 'Sprint has started', ar: 'بدأ السبرينت' },
  'predict.sqStarted': { en: 'Sprint qualifying started', ar: 'بدأ تصفيات السبرينت' },

  // Lock timeline
  'lock.format': { en: 'Format', ar: 'النظام' },
  'lock.sprint': { en: 'Sprint', ar: 'سبرينت' },
  'lock.standard': { en: 'Standard', ar: 'عادي' },
  'lock.gpAndSprint': { en: 'GP + Sprint', ar: 'سباق + سبرينت' },
  'lock.gpOnly': { en: 'GP only', ar: 'سباق فقط' },
  'lock.gpLock': { en: 'GP lock', ar: 'قفل السباق' },
  'lock.poleLock': { en: 'Pole lock', ar: 'قفل البول' },
  'lock.sprintLock': { en: 'Sprint lock', ar: 'قفل السبرينت' },
  'lock.sPoleLock': { en: 'S-Pole lock', ar: 'قفل بول السبرينت' },

  // Standings
  'standings.title': { en: 'Standings', ar: 'الترتيب' },
  'standings.league': { en: 'League', ar: 'الدوري' },
  'standings.drivers': { en: 'Drivers', ar: 'السائقون' },
  'standings.loading': { en: 'Loading the league table…', ar: 'جارٍ تحميل جدول الدوري…' },
  'standings.errorTitle': { en: 'League table unavailable', ar: 'جدول الدوري غير متاح' },
  'standings.errorBody': { en: 'The leaderboard could not be loaded. Check your connection and reopen this tab.', ar: 'تعذّر تحميل الترتيب. تأكد من الاتصال وأعد فتح الصفحة.' },
  'standings.emptyTitle': { en: 'No league yet', ar: 'الدوري لم يبدأ بعد' },
  'standings.emptyBody': { en: 'Leagues launch soon — your table and podium will appear here once scoring begins.', ar: 'الجدول والمنصة هيظهروا هنا أول ما يبدأ احتساب النقاط.' },
  'standings.viewEntry': { en: 'View 2027 Entry List', ar: 'عرض قائمة 2027' },
  'standings.preseasonNotice': {
    en: 'The 2027 season has not started yet — drivers are grouped by team below, not ranked by points.',
    ar: 'موسم 2027 لسه ما بدأش — السائقون متجمعين بالفرق بدون ترتيب نقاط.',
  },
  'standings.entryList': { en: '2027 entry list', ar: 'قائمة موسم 2027' },
  'standings.exact': { en: 'exact', ar: 'مطابق' },
  'standings.poles': { en: 'poles', ar: 'بول' },
  'standings.rounds': { en: 'rounds', ar: 'جولة' },
  'standings.tied': { en: 'TIED', ar: 'تعادل' },
  'standings.leadsBy': { en: 'LEADS BY', ar: 'يتقدم بـ' },
  'standings.behind': { en: 'BEHIND', ar: 'فارق' },

  // H2H (1v1)
  'h2h.title': { en: 'Head-to-head', ar: 'مواجهة 1 ضد 1' },
  'h2h.vs': { en: 'VS', ar: 'ضد' },
  'h2h.wins': { en: 'WINS', ar: 'انتصارات' },
  'h2h.points': { en: 'POINTS', ar: 'نقاط' },
  'h2h.best': { en: 'BEST', ar: 'أعلى جولة' },
  'h2h.loading': { en: 'Loading your league…', ar: 'جارٍ تحميل بيانات الدوري…' },
  'h2h.errorTitle': { en: 'League unavailable', ar: 'الدوري غير متاح' },
  'h2h.errorBody': { en: 'The league could not be loaded. Check your connection and reopen this tab.', ar: 'تعذّر تحميل بيانات الدوري. تأكد من الاتصال وأعد المحاولة.' },
  'h2h.emptyTitle': { en: 'Your first duel starts here', ar: 'أول مواجهة ليك بتبدأ هنا' },
  'h2h.emptyBody': { en: 'Leagues launch soon — pick a rival and compare every round once the season opens.', ar: 'اختار منافسك وقارن نقطكم جولة بجولة أول ما الموسم يفتح.' },
  'h2h.howScores': { en: 'How a duel scores', ar: 'إزاي المواجهة بتتحسب' },
  'h2h.howScoresBody': {
    en: "Every round, your prediction points face your rival's. Most points wins the round — wins, total points and best round decide the duel.",
    ar: 'كل جولة نقاطك بتواجه نقاط منافسك. الأكثر نقاطًا يكسب الجولة — الانتصارات وإجمالي النقاط وأعلى جولة بتحسم المواجهة.',
  },
  'h2h.noScored': {
    en: 'No scored rounds yet — bars update live after each race.',
    ar: 'لسه ما فيش جولات محسوبة — الأشرطة بتتحدث تلقائيًا بعد كل سباق.',
  },
  'h2h.negativeNote': {
    en: 'A round can score below zero — missing the Top 10 costs −15 points, and wrong places lose points too.',
    ar: 'ممكن الجولة تسجل تحت الصفر — تفويت توقع Top 10 بيخصم 15 نقطة، والمراكز الغلط بتخصم نقاط كمان.',
  },

  // Weekend
  'weekend.title': { en: 'Weekend', ar: 'الجولة' },
  'weekend.hint': { en: 'Tap a race for track, session times and reminders.', ar: 'اضغط على أي سباق لعرض الحلبة ومواعيد الحصص.' },
  'weekend.emptyCompleted': {
    en: 'No completed rounds yet — results will appear here once racing starts.',
    ar: 'لسه ما فيش جولات مكتملة — النتائج هتظهر هنا أول ما السباقات تبدأ.',
  },
  'weekend.predictNext': { en: 'Predict the next GP', ar: 'توقّع السباق القادم' },
  'weekend.predictThis': { en: 'Predict this GP', ar: 'توقّع الجولة دي' },
  'weekend.viewResults': { en: 'View results', ar: 'عرض النتائج' },
  'weekend.sectors': { en: 'Sectors', ar: 'القطاعات' },
  'weekend.corners': { en: 'Corners', ar: 'المنعطفات' },
  'weekend.fast': { en: 'Fast', ar: 'سريع' },
  'weekend.medium': { en: 'Medium', ar: 'متوسط' },
  'weekend.braking': { en: 'Braking', ar: 'كبح' },
  'weekend.trackDataTbd': { en: 'Track data TBD.', ar: 'بيانات الحلبة غير متاحة بعد.' },
  'weekend.schedule': { en: 'Weekend schedule', ar: 'جدول الجولة' },
  'weekend.scheduleNote': {
    en: 'Egypt time (Africa/Cairo) — official session starts.',
    ar: 'بتوقيت القاهرة — مواعيد الحصص الرسمية.',
  },
  'weekend.remindersOn': { en: 'Auto reminders ON · manage in Profile', ar: 'التذكيرات التلقائية شغّالة · من الحساب' },
  'weekend.remindersOff': { en: 'Reminders off · enable in Profile', ar: 'التذكيرات مقفولة · فعّلها من الحساب' },

  // Results
  'results.title': { en: 'Results', ar: 'النتائج' },
  'results.loading': { en: 'Loading official results…', ar: 'جارٍ تحميل النتائج الرسمية…' },
  'results.emptyNotice': {
    en: 'No 2027 results yet — finalized podiums and your points breakdown appear here right after each race.',
    ar: 'لسه ما فيش نتائج لموسم 2027 — المنصة وتفاصيل نقاطك هتظهر هنا بعد كل سباق مباشرةً.',
  },
  'results.upcoming': { en: 'UPCOMING', ar: 'قادم' },
  'results.completedRound': { en: 'Completed round', ar: 'جولة مكتملة' },
  'results.pole': { en: 'Pole', ar: 'البول' },
  'results.fastestLap': { en: 'Fastest Lap', ar: 'أسرع لفة' },

  // Rules
  'rules.title': { en: 'Rules', ar: 'القواعد' },
  'rules.intro': {
    en: 'Predict the Top 10, plus three bonus picks — pole, fastest lap and DNF. Points are awarded after the chequered flag.',
    ar: 'توقّع أول 10 مراكز + 3 اختيارات بونص: الـ Pole، أسرع لفة، وDNF. النقاط بتتحسب بعد نهاية السباق.',
  },
  'rules.season': { en: '2027 season: 24 rounds · 10 sprint weekends.', ar: 'موسم 2027: 24 جولة · منها 10 جولات سبرينت.' },
  'rules.top10Card': { en: 'Top 10 accuracy', ar: 'دقة أول 10 مراكز' },
  'rules.bonusCard': { en: 'Bonuses & penalty', ar: 'البونص والعقوبات' },
  'rules.lockCard': { en: 'Lock deadlines', ar: 'مواعيد القفل' },
  'rules.lock1': { en: 'Pole position pick closes when qualifying starts.', ar: 'توقع الـ Pole بيقفل مع بداية التصفيات.' },
  'rules.lock2': { en: 'Top 10, fastest lap and DNF picks close when the race starts.', ar: 'توقعات أول 10 وأسرع لفة وDNF بتقفل مع بداية السباق.' },
  'rules.lock3': { en: 'Locking is automatic — late or missing picks are not accepted.', ar: 'القفل تلقائي — مش بيُقبل أي توقع متأخر.' },
  'rules.maxCard': { en: 'Max points per weekend', ar: 'أقصى نقاط في الجولة' },
  'rules.sprintTitle': { en: 'Sprint weekends', ar: 'جولات السبرينت' },
  'rules.sprintIntro': {
    en: "On sprint weekends, Sprint mode appears in Predict. You predict the first 8 sprint positions (exact only) plus the sprint pole. Sprint points add directly to that round's total.",
    ar: 'في جولات السبرينت بيظهر تبويب السبرينت في التوقع: توقع أول 8 مراكز (مطابق فقط) + بول السبرينت، ونقاطها بتتضاف مباشرة لإجمالي الجولة.',
  },
  'rules.sprintPointsCard': { en: 'Sprint points', ar: 'نقاط السبرينت' },
  'rules.sprintLockCard': { en: 'Sprint lock deadlines', ar: 'مواعيد قفل السبرينت' },
  'rules.sprintLock1': { en: 'Sprint pole pick closes when sprint qualifying starts.', ar: 'توقع بول السبرينت بيقفل مع بداية تصفيات السبرينت.' },
  'rules.sprintLock2': { en: 'Sprint top 8 picks close when the sprint starts.', ar: 'توقع أول 8 في السبرينت بيقفل مع بداية سباق السبرينت.' },
  'rules.sprintLock3': { en: 'The sprint pole is a separate pick, saved on its own.', ar: 'بول السبرينت اختيار منفصل وبيتحفظ لوحده.' },

  // Stewards / Admin
  'admin.title': { en: 'Stewards', ar: 'غرفة التحكم' },
  'admin.backup': { en: 'Backup JSON', ar: 'نسخة JSON' },
  'admin.forceSync': { en: 'Force Sync Round', ar: 'مزامنة الجولة' },
  'admin.targetRound': { en: 'Target Grand Prix Round', ar: 'الجولة المستهدفة' },
  'admin.radarTitle': { en: 'Live Pick Status Radar', ar: 'رادار حالة التوقعات' },
  'admin.radarDesc': { en: 'See who locked in for', ar: 'شوف مين قفل توقعه لجولة' },
  'admin.lockedBadge': { en: 'Locked', ar: 'قفلوا' },
  'admin.scoreTitle': { en: 'Score & Penalty Override', ar: 'تعديل النقاط والعقوبات' },
  'admin.scoreDesc': { en: 'Adjust round points or waive a -15 missed-submission penalty', ar: 'عدّل نقاط الجولة أو ارفع خصم عدم الإرسال' },
  'admin.picksTitle': { en: 'Stewards Pick Override', ar: 'تعديل توقعات اللاعب' },
  'admin.picksDesc': { en: 'Enter or edit Pole, Fastest Lap, DNF & Top 10 grid for any player', ar: 'أضف أو عدّل الـ Pole وأسرع لفة وDNF وأول 10 لأي لاعب' },
  'admin.locksTitle': { en: 'Adjust Lock Deadlines', ar: 'تعديل مواعيد القفل' },
  'admin.locksDesc': { en: 'Set exact date & time for Qualifying, Race, and Sprint lock times', ar: 'حدّد تاريخ ووقت قفل التصفيات والسباق والسبرينت بدقة' },
  'admin.resultsTitle': { en: 'Manual Race Results Entry', ar: 'إدخال نتائج السباق يدويًا' },
  'admin.resultsDesc': { en: 'Select P1-P10 finishing order & retired DNF drivers to score immediately', ar: 'اختار ترتيب P1–P10 والمنسحبين DNF لحساب النقاط فورًا' },
  'admin.membersTitle': { en: 'Player Manager', ar: 'إدارة اللاعبين' },
  'admin.membersDesc': { en: 'Rename player display names, grant admin, or remove accounts', ar: 'غيّر الأسماء، امنح صلاحية أدمن، أو احذف الحسابات' },
  'admin.playersBadge': { en: 'Players', ar: 'لاعب' },
  'admin.auditTitle': { en: 'Audit Log', ar: 'سجل الإجراءات' },
  'admin.auditDesc': { en: 'Recent Steward actions recorded automatically', ar: 'آخر تعديلات الأدمن مسجّلة تلقائيًا' },
  'admin.noMembers': { en: 'No league members found yet.', ar: 'لسه ما فيش أعضاء في الدوري.' },
  'admin.noAudit': { en: 'No admin actions recorded yet.', ar: 'ما فيش إجراءات مسجّلة بعد.' },
  'admin.selectPlayer': { en: '— Select player —', ar: '— اختر لاعب —' },
  'admin.saveScore': { en: 'Save Score Override', ar: 'حفظ تعديل النقاط' },
  'admin.savePicks': { en: 'Save Player Picks Override', ar: 'حفظ تعديل التوقعات' },
  'admin.updateLocks': { en: 'Update Lock Deadlines', ar: 'تحديث مواعيد القفل' },
  'admin.saveResults': { en: 'Save & Score Round', ar: 'حفظ وحساب الجولة' },
  'admin.makeAdmin': { en: 'Make Admin', ar: 'ترقية لأدمن' },
  'admin.demote': { en: 'Demote', ar: 'إلغاء الأدمن' },
  'admin.remove': { en: 'Remove', ar: 'حذف' },
  'admin.scorePointsPlaceholder': { en: 'Round points', ar: 'نقاط الجولة' },
  'admin.scoreReasonPlaceholder': { en: 'Reason (e.g. FIA penalty)', ar: 'السبب (مثلاً عقوبة FIA)' },
  'admin.poleLockLabel': { en: 'Quali / Pole lock', ar: 'قفل التصفيات / Pole' },
  'admin.raceLockLabel': { en: 'Race lock', ar: 'قفل السباق' },
  'admin.sprintPoleLockLabel': { en: 'Sprint Quali / Pole lock', ar: 'قفل تصفيات السبرينت' },
  'admin.sprintLockLabel': { en: 'Sprint lock', ar: 'قفل السبرينت' },
  'admin.resetLocks': { en: 'Reset to official times', ar: 'رجّع للمواعيد الرسمية' },
  'admin.sprintWeekend': { en: 'Sprint weekend', ar: 'جولة سبرينت' },
  'admin.statusConfirmed': { en: 'Confirmed', ar: 'مؤكد' },
  'admin.statusTbd': { en: 'TBD', ar: 'لم يتحدد' },
  'admin.statusPostponed': { en: 'Postponed', ar: 'مؤجل' },
  'admin.statusCancelled': { en: 'Cancelled', ar: 'ملغى' },
  'search.driversPlaceholder': { en: 'Search drivers or teams', ar: 'ابحث عن سائق أو فريق' },
  'search.driversAria': { en: 'Search drivers', ar: 'ابحث عن سائق' },
  // Profile / updates (Arabic audit 2026-12-24, preserved)
  'header.signIn': { en: 'Sign in', ar: 'تسجيل الدخول' },
  'header.signInAria': { en: 'Sign in to your profile', ar: 'تسجيل الدخول لحسابك' },
  'header.profileAria': { en: 'Profile —', ar: 'الحساب —' },
  'header.toLight': { en: 'Switch to light mode', ar: 'التبديل للوضع الفاتح' },
  'header.toDark': { en: 'Switch to dark mode', ar: 'التبديل للوضع الغامق' },
  'profile.backAria': { en: 'Back to previous screen', ar: 'رجوع للشاشة السابقة' },
  'profile.logoAlt': { en: 'DOWNFORCE logo', ar: 'شعار DOWNFORCE' },
  'profile.signInIntro': {
    en: 'Sign in so your display name follows you across devices. Manage automatic race reminders below.',
    ar: 'سجّل دخولك عشان اسم العرض يمشي معاك على كل أجهزتك. واتحكم في تذكيرات السباقات التلقائية تحت.',
  },
  'profile.continueGoogleDisabled': { en: 'Continue with Google — disabled', ar: 'المتابعة بـGoogle — غير متاحة' },
  'profile.signedInGoogle': { en: 'Signed in with Google', ar: 'مسجّل الدخول بـGoogle' },
  'profile.noPoints': { en: 'No points yet — the league starts with the season.', ar: 'لسه مفيش نقاط — الدوري بيبدأ مع الموسم.' },
  'profile.checkingSignIn': { en: 'Checking sign-in…', ar: 'جارٍ التحقق من تسجيل الدخول…' },
  'profile.openingGoogle': { en: 'Opening Google sign-in…', ar: 'جارٍ فتح تسجيل دخول Google…' },
  'profile.continueGoogle': { en: 'Continue with Google', ar: 'المتابعة بـGoogle' },
  'profile.cancelSignIn': { en: 'Cancel sign-in', ar: 'إلغاء تسجيل الدخول' },
  'profile.signInFailed': { en: 'Sign-in failed:', ar: 'فشل تسجيل الدخول:' },
  'profile.signInRedirect': {
    en: 'You will be taken to Google in your browser, then returned to the app to finish signing in.',
    ar: 'هتتنقل لـGoogle في المتصفح، وبعدين ترجع للتطبيق عشان تكمّل تسجيل الدخول.',
  },
  'profile.nameShownLabel': { en: 'Name shown in the league', ar: 'الاسم الظاهر في الدوري' },
  'profile.characters': { en: 'characters', ar: 'حرف' },
  'profile.savedAccount': { en: 'Saved to your account.', ar: 'اتحفظ في حسابك.' },
  'profile.savedDeviceOnly': { en: 'Saved on this device only — couldn’t reach your account.', ar: 'اتحفظ على الجهاز ده بس — مقدرناش نوصل لحسابك.' },
  'profile.savedDevice': { en: 'Saved on this device.', ar: 'اتحفظ على الجهاز ده.' },
  'profile.nameEmpty': { en: 'Enter a name — it can’t be empty.', ar: 'اكتب اسم — مينفعش يكون فاضي.' },
  'profile.saving': { en: 'Saving…', ar: 'جارٍ الحفظ…' },
  'profile.nameShownDesc': {
    en: 'This is the name shown for you in the league — in the header, the standings and the leaderboard.',
    ar: 'ده الاسم اللي بيظهر بيه في الدوري — في الهيدر والترتيب ولوحة الصدارة.',
  },
  'profile.statusSignedIn': { en: 'Signed in', ar: 'تسجيل الدخول' },
  'profile.yes': { en: 'Yes', ar: 'نعم' },
  'profile.no': { en: 'No', ar: 'لا' },
  'profile.statusSync': { en: 'Account sync', ar: 'مزامنة الحساب' },
  'profile.connected': { en: 'Connected', ar: 'متصل' },
  'profile.notConnected': { en: 'Not connected', ar: 'غير متصل' },
  'profile.statusPicks': { en: 'Picks stored', ar: 'التوقعات المحفوظة' },
  'profile.onDeviceOnly': { en: 'On this device only', ar: 'على الجهاز ده بس' },
  'profile.statusSeason': { en: 'Season', ar: 'الموسم' },
  'profile.seasonValue': { en: '2027 · 24 rounds · 11 teams · 22 drivers', ar: '2027 · 24 جولة · 11 فريقًا · 22 سائقًا' },
  'profile.toggleReminders': { en: 'Toggle automatic race reminders', ar: 'تشغيل أو إيقاف تذكيرات السباقات التلقائية' },
  'profile.notifNotGranted': { en: 'Notification permission was not granted on this device.', ar: 'إذن الإشعارات مش متفعّل على الجهاز ده.' },
  'profile.remindersEnabled': { en: 'Auto reminders enabled for upcoming rounds.', ar: 'اتفعّلت التذكيرات التلقائية للجولات الجاية.' },
  'profile.remindersCancelled': { en: 'All pending reminders cancelled.', ar: 'اتلغت كل التذكيرات المعلّقة.' },
  'profile.updatesDescNative': {
    en: 'The app checks for new builds automatically on launch. You can also check right now — nothing downloads without your tap.',
    ar: 'التطبيق بيتحقق من النسخ الجديدة تلقائيًا عند الفتح. وتقدر تتحقق دلوقتي كمان — مفيش حاجة بتنزل من غير ما تدوس.',
  },
  'profile.updatesDescWeb': {
    en: 'The app checks for new builds automatically on launch on your phone.',
    ar: 'التطبيق بيتحقق من النسخ الجديدة تلقائيًا عند الفتح على موبايلك.',
  },
  'profile.updateAvailable': { en: 'Update available —', ar: 'فيه تحديث متاح —' },
  'profile.downloadUpdate': { en: 'Download update', ar: 'تنزيل التحديث' },
  'profile.opening': { en: 'Opening…', ar: 'جارٍ الفتح…' },
  'profile.upToDate': { en: 'You’re up to date.', ar: 'إنت على أحدث نسخة.' },
  'profile.checkFailed': { en: 'Couldn’t check for updates — check your connection and try again.', ar: 'مقدرناش نتحقق من التحديثات — راجع اتصالك وحاول تاني.' },
  'profile.checkNoResult': { en: 'The update check didn’t return a result — try again.', ar: 'التحقق من التحديثات مرجعش نتيجة — حاول تاني.' },
  'profile.checkingUpdates': { en: 'Checking for updates…', ar: 'جارٍ التحقق من التحديثات…' },
  'profile.checkUpdates': { en: 'Check for updates', ar: 'التحقق من التحديثات' },
  'reminders.closeAria': { en: 'Close reminders prompt', ar: 'إغلاق تنبيه التذكيرات' },
  'reminders.dismissAria': { en: 'Dismiss reminders prompt', ar: 'تجاهل تنبيه التذكيرات' },
  'update.availableLabel': { en: 'Update available', ar: 'تحديث متاح' },
  'update.newBuild': { en: 'New build', ar: 'نسخة جديدة' },
  'update.closeAria': { en: 'Close update notice', ar: 'إغلاق إشعار التحديث' },
  'update.dismissAria': { en: 'Dismiss update notice', ar: 'تجاهل إشعار التحديث' },
  'update.verifyingIntegrity': { en: 'Verifying package integrity…', ar: 'جارٍ التحقق من سلامة الحزمة…' },
  'update.openingInstaller': { en: 'Opening Android installer…', ar: 'جارٍ فتح مثبّت Android…' },
  'update.downloading': { en: 'Downloading', ar: 'جارٍ التنزيل' },
  'update.startingDownload': { en: 'Starting download…', ar: 'جارٍ بدء التنزيل…' },
  'update.readyInstall': { en: 'Ready to install', ar: 'جاهز للتثبيت' },
  'update.allowInstalls': { en: 'Allow app installs', ar: 'السماح بتثبيت التطبيقات' },
  'update.allowedInstall': { en: 'I allowed it — Install now', ar: 'سمحت — ثبّت دلوقتي' },
  'update.verifying': { en: 'Verifying…', ar: 'جارٍ التحقق…' },
  'update.launchingInstaller': { en: 'Launching installer…', ar: 'جارٍ تشغيل المثبّت…' },
  'lock.locksAtCairo': { en: 'locks', ar: 'يُغلق' },
  'admin.dnfTitle': { en: 'Race DNF — retired drivers', ar: 'DNF السباق — السائقون المنسحبون' },
  'admin.dnfSelected': { en: 'selected', ar: 'مختار' },
  'admin.dnfDesc': {
    en: 'Tap every driver who retired from the race — multiple DNFs are allowed. Anyone who picked any one of them gets the DNF point. Race only, no Sprint DNF.',
    ar: 'علّم على كل سائق انسحب من السباق — ينفع تختار كذا DNF. أي حد اختار أي واحد منهم بياخد نقطة الـDNF. للسباق بس، مفيش DNF للسبرينت.',
  },
  'admin.waivePenalty': { en: 'Waive negative (-15) missed-submission penalty', ar: 'إلغاء خصم عدم الإرسال (-15)' },
} as const

export type MessageKey = keyof typeof MESSAGES

export function t(key: MessageKey, lang: Lang = currentLang): string {
  return MESSAGES[key][lang]
}
