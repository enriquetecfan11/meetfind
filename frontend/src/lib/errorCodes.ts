import i18n from '@/i18n'

/** Fields the Rust side adds (additively) to events that carry a user-visible message. */
export interface CodedPayload {
  code?: string
  params?: Record<string, unknown>
}

const ROLE_KEYS = new Set(['microphone', 'system'])

/**
 * Translates a backend error/notice by its stable `code`.
 *
 * Rust keeps sending its English text (`fallback`) so older listeners and unknown codes still
 * show something readable; known codes are rendered in the active UI language.
 */
export function translateCoded(payload: CodedPayload, fallback: string): string {
  const { code, params = {} } = payload
  if (!code) return fallback

  const key = `errors.codes.${code}`
  if (!i18n.exists(key)) return fallback

  const resolved: Record<string, unknown> = { ...params }
  if (typeof resolved.role === 'string' && ROLE_KEYS.has(resolved.role)) {
    resolved.role = i18n.t(`errors.roles.${resolved.role}`)
  }
  return i18n.t(key, resolved) as string
}

/** Wraps an untranslated technical error (e.g. a Rust `Err(String)`) in a translated sentence. */
export function genericError(error: unknown): string {
  const detail = error instanceof Error ? error.message : String(error)
  return i18n.t('errors.generic', { detail }) as string
}
