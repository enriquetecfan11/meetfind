import { enUS, es } from 'date-fns/locale'
import type { Locale } from 'date-fns'
import i18n from '@/i18n'

/** date-fns locale matching the active UI language. */
export function getDateFnsLocale(language: string = i18n.language): Locale {
  return language.startsWith('es') ? es : enUS
}

/** BCP-47 tag for Intl / toLocale* calls matching the active UI language. */
export function getIntlLocale(language: string = i18n.language): string {
  return language.startsWith('es') ? 'es-ES' : 'en-US'
}
