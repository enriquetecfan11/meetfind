"use client"

import { useTranslation } from "react-i18next"
import { invoke } from "@tauri-apps/api/core"
import { toast } from "sonner"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import i18n, { SUPPORTED_LANGUAGES, cacheLanguage, isSupportedLanguage } from "@/i18n"
import { saveUiLanguage } from "@/lib/preferences"

/** Selector for the interface language (not the transcription or summary language). */
export function UiLanguageSettings() {
  const { t, i18n: instance } = useTranslation()
  const current = isSupportedLanguage(instance.resolvedLanguage) ? instance.resolvedLanguage : "es"

  const handleChange = async (value: string) => {
    if (!isSupportedLanguage(value)) return
    try {
      await saveUiLanguage(value)
      cacheLanguage(value)
      await i18n.changeLanguage(value)
      // Rust owns the tray menu and notifications, so it needs the new language too.
      await invoke("set_ui_language", { language: value }).catch((error) => {
        console.error("[UiLanguageSettings] set_ui_language failed:", error)
      })
    } catch (error) {
      console.error("Failed to save UI language:", error)
      toast.error(t("settings.uiLanguage.saveError"))
    }
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
      <div className="flex items-center justify-between gap-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{t("settings.uiLanguage.title")}</h3>
          <p className="text-sm text-gray-600">{t("settings.uiLanguage.description")}</p>
        </div>
        <Select value={current} onValueChange={handleChange}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SUPPORTED_LANGUAGES.map((code) => (
              <SelectItem key={code} value={code}>
                {t(`settings.uiLanguage.options.${code}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
