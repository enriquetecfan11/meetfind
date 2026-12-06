'use client'

import { useEffect } from 'react'
import { I18nextProvider } from 'react-i18next'
import { invoke } from '@tauri-apps/api/core'
import i18n, { cacheLanguage, type UiLanguage } from '@/i18n'
import { getSavedUiLanguage } from '@/lib/preferences'

function applyLanguage(language: UiLanguage) {
  cacheLanguage(language)
  document.documentElement.lang = language
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = i18n.language

    const onChanged = (lng: string) => {
      document.documentElement.lang = lng
    }
    i18n.on('languageChanged', onChanged)

    // plugin-store is the source of truth; the localStorage mirror only avoids a flash.
    getSavedUiLanguage().then((saved) => {
      const language = (saved ?? (i18n.language as UiLanguage))
      if (language !== i18n.language) {
        i18n.changeLanguage(language)
      }
      applyLanguage(language)
      // Keep Rust (tray, notifications) in sync; command lands in a later block.
      invoke('set_ui_language', { language }).catch(() => {})
    })

    return () => {
      i18n.off('languageChanged', onChanged)
    }
  }, [])

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
}
