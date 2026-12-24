// Lightweight EN/AR i18n + RTL engine for DOWNFORCE.
// Priority: saved user choice in localStorage -> phone/browser default locale
// (navigator.languages / navigator.language starting with 'ar') -> 'en'.
// Mirrors the theme store pattern (useSyncExternalStore) so every screen
// updates instantly with zero React Context wrapper overhead.

import { useSyncExternalStore } from 'react'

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

const MESSAGES = {
  // Navigation
  'nav.home': { en: 'Paddock', ar: 'البادوك' },
  'nav.predict': { en: 'Predict', ar: 'توقّع' },
  'nav.standings': { en: 'Standings', ar: 'الترتيب' },
  'nav.h2h': { en: '1v1', ar: '1 ضد 1' },
  'nav.weekend': { en: 'Weekend', ar: 'الجولة' },
  'nav.sections': { en: 'Sections', ar: 'الأقسام' },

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
  // Header (sign-in chip & theme toggle)
  'header.signIn': { en: 'Sign in', ar: 'تسجيل الدخول' },
  'header.signInAria': { en: 'Sign in to your profile', ar: 'تسجيل الدخول لحسابك' },
  'header.profileAria': { en: 'Profile —', ar: 'الحساب —' },
  'header.toLight': { en: 'Switch to light mode', ar: 'التبديل للوضع الفاتح' },
  'header.toDark': { en: 'Switch to dark mode', ar: 'التبديل للوضع الغامق' },

  // Profile body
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

  // Reminders / update prompt chrome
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
} as const

export type MessageKey = keyof typeof MESSAGES

export function t(key: MessageKey, lang: Lang = currentLang): string {
  return MESSAGES[key][lang]
}
