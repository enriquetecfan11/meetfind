import { DEFAULT_LANGUAGE, isSupportedLanguage, type UiLanguage } from '@/i18n'

const STORE_FILE = 'preferences.json'
const UI_LANGUAGE_KEY = 'ui_language'

async function loadStore() {
  const { Store } = await import('@tauri-apps/plugin-store')
  return Store.load(STORE_FILE)
}

/** Reads the saved UI language from plugin-store, or null when none was saved yet. */
export async function getSavedUiLanguage(): Promise<UiLanguage | null> {
  try {
    const store = await loadStore()
    const value = await store.get<string>(UI_LANGUAGE_KEY)
    return isSupportedLanguage(value) ? value : null
  } catch (error) {
    console.error('[preferences] Failed to read UI language:', error)
    return null
  }
}

export async function saveUiLanguage(language: UiLanguage): Promise<void> {
  const store = await loadStore()
  await store.set(UI_LANGUAGE_KEY, language)
  await store.save()
}

export { DEFAULT_LANGUAGE }
