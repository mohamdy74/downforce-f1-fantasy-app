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
  'nav.predict': { en: 'Predict', ar: 'توقع' },
  'nav.standings': { en: 'Standings', ar: 'الترتيب' },
  'nav.h2h': { en: '1v1', ar: '١ ضد ١' },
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
  'header.langLabel': { en: 'Switch to Arabic', ar: 'التبديل للإنجليزية' },
  'header.langBadge': { en: 'ع', ar: 'EN' },

  // Profile & Settings
  'profile.title': { en: 'Profile', ar: 'الحساب' },
  'profile.back': { en: 'Back', ar: 'رجوع' },
  'profile.language': { en: 'Language', ar: 'اللغة' },
  'profile.languageDesc': { en: 'Auto-detected from your phone on first launch.', ar: 'بيتم التعرف تلقائيًا من لغة موبايلك عند أول فتح.' },
  'profile.displayName': { en: 'Display name', ar: 'اسم العرض' },
  'profile.edit': { en: 'Edit', ar: 'تعديل' },
  'profile.save': { en: 'Save', ar: 'حفظ' },
  'profile.cancel': { en: 'Cancel', ar: 'إلغاء' },
  'profile.signOut': { en: 'Sign out', ar: 'تسجيل خروج' },
  'profile.accountStatus': { en: 'Account status', ar: 'حالة الحساب' },
  'profile.reminders': { en: 'Race reminders', ar: 'تذكيرات السباقات' },
  'profile.remindersDesc': { en: 'Auto-syncs upcoming 3 rounds · cancels once picks are saved.', ar: 'بتتجدول تلقائيًا لأقرب 3 جولات وبتتلغي أول ما تحفظ توقعك.' },
  'profile.updates': { en: 'App updates', ar: 'تحديثات التطبيق' },

  // Prompts
  'reminders.title': { en: 'Turn on race reminders?', ar: 'تفعيل تذكيرات السباقات؟' },
  'reminders.body': {
    en: 'Get automatic native alerts before Qualifying, Sprint, and Grand Prix lock — only for your upcoming 3 rounds, and cancelled automatically once you save your picks.',
    ar: 'استقبل تنبيهات تلقائية قبل قفل الكوالي والسبرينت والسباق لأقرب 3 جولات فقط، وبتتلغي تلقائيًا أول ما تحفظ توقعاتك.',
  },
  'reminders.enable': { en: 'Enable reminders', ar: 'تفعيل التذكيرات' },
  'reminders.enabling': { en: 'Enabling…', ar: 'جارٍ التفعيل…' },
  'reminders.later': { en: 'Not now', ar: 'مش دلوقتي' },
  'update.now': { en: 'Update now', ar: 'تحديث الآن' },
  'update.later': { en: 'Later', ar: 'لاحقًا' },
  'update.retry': { en: 'Retry update', ar: 'إعادة المحاولة' },
  'update.ready': {
    en: 'A newer version is ready. Download and install it directly without leaving the app.',
    ar: 'فيه نسخة أحدث جاهزة. نزّلها وثبّتها مباشرة من جوه التطبيق.',
  },
} as const

export type MessageKey = keyof typeof MESSAGES

export function t(key: MessageKey, lang: Lang = currentLang): string {
  return MESSAGES[key][lang]
}
