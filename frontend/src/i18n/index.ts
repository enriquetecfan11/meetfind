import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import es from './locales/es.json'
import en from './locales/en.json'

export const SUPPORTED_LANGUAGES = ['es', 'en'] as const
export type UiLanguage = (typeof SUPPORTED_LANGUAGES)[number]
export const DEFAULT_LANGUAGE: UiLanguage = 'es'
export const FALLBACK_LANGUAGE: UiLanguage = 'en'

// Synchronous mirror of the plugin-store value so the first render already uses
// the right language (the store itself is async). plugin-store stays the source of truth.
const LOCAL_CACHE_KEY = 'uiLanguage'

export function isSupportedLanguage(value: unknown): value is UiLanguage {
  return typeof value === 'string' && (SUPPORTED_LANGUAGES as readonly string[]).includes(value)
}

export function readCachedLanguage(): UiLanguage {
  try {
    const cached = typeof window !== 'undefined' ? window.localStorage.getItem(LOCAL_CACHE_KEY) : null
    if (isSupportedLanguage(cached)) return cached
  } catch {
    // localStorage unavailable: fall through to the default
  }
  return DEFAULT_LANGUAGE
}

export function cacheLanguage(language: UiLanguage) {
  try {
    window.localStorage.setItem(LOCAL_CACHE_KEY, language)
  } catch {
    // ignore
  }
}

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      es: { translation: es },
      en: { translation: en },
    },
    lng: readCachedLanguage(),
    fallbackLng: FALLBACK_LANGUAGE,
    supportedLngs: [...SUPPORTED_LANGUAGES],
    interpolation: { escapeValue: false }, // React already escapes
    initAsync: false,
  })
}

export default i18n
