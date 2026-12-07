'use client'

import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useTranslation()

  useEffect(() => {
    console.error('[ErrorPage] Render failed:', error)
  }, [error])

  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4">
      <p className="text-sm text-gray-600">{t('errorPage.title')}</p>
      <button
        onClick={reset}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-brand-midnight hover:bg-blue-700"
      >
        {t('errorPage.retry')}
      </button>
    </div>
  )
}
