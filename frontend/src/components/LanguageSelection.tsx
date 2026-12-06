import React, { useState, useEffect } from 'react';
import { Globe } from 'lucide-react';
import { toast } from 'sonner';
import { useConfig } from '@/contexts/ConfigContext';
import { useTranslation, Trans } from 'react-i18next';
import { LANGUAGES, getLanguageLabel, isAutoLanguage } from '@/constants/languages';

export type { Language } from '@/constants/languages';


interface LanguageSelectionProps {
  selectedLanguage: string;
  onLanguageChange: (language: string) => void;
  disabled?: boolean;
  provider?: 'localWhisper' | 'parakeet' | 'deepgram' | 'elevenLabs' | 'groq' | 'openai';
}

export function LanguageSelection({
  selectedLanguage,
  onLanguageChange,
  disabled = false,
  provider = 'localWhisper'
}: LanguageSelectionProps) {
  const { t } = useTranslation();
  const [saving, setSaving] = useState(false);
  const { setSelectedLanguage } = useConfig();

  // Parakeet only supports auto-detection (doesn't support manual language selection)
  const isParakeet = provider === 'parakeet';
  const availableLanguages = isParakeet
    ? LANGUAGES.filter(lang => isAutoLanguage(lang.code))
    : LANGUAGES;

  const handleLanguageChange = async (languageCode: string) => {
    setSaving(true);
    try {
      // Save language preference to localStorage and sync to backend
      setSelectedLanguage(languageCode);
      onLanguageChange(languageCode);
      console.log('Language preference saved:', languageCode);

      // Show success toast
      toast.success(t('transcriptionLanguage.saved'), {
        description: t('transcriptionLanguage.savedDescription', { language: getLanguageLabel(languageCode) })
      });
    } catch (error) {
      console.error('Failed to save language preference:', error);
      toast.error(t('transcriptionLanguage.saveError'), {
        description: error instanceof Error ? error.message : String(error)
      });
    } finally {
      setSaving(false);
    }
  };

  // Find the selected language name for display
  const selectedLanguageName = getLanguageLabel(selectedLanguage);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-gray-600" />
          <h4 className="text-sm font-medium text-gray-900">{t('transcriptionLanguage.title')}</h4>
        </div>
      </div>

      <div className="space-y-2">
        <select
          value={selectedLanguage}
          onChange={(e) => handleLanguageChange(e.target.value)}
          disabled={disabled || saving}
          className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
        >
          {availableLanguages.map((language) => (
            <option key={language.code} value={language.code}>
              {getLanguageLabel(language.code)}
              {!isAutoLanguage(language.code) && ` (${language.code})`}
            </option>
          ))}
        </select>

        {/* Parakeet language limitation warning */}
        {isParakeet && (
          <div className="p-2 bg-amber-50 border border-amber-200 rounded text-amber-800">
            <p className="font-medium">{t('transcriptionLanguage.parakeet.title')}</p>
            <p className="mt-1 text-xs">{t('transcriptionLanguage.parakeet.body')}</p>
          </div>
        )}

        {/* Info text */}
        <div className="text-xs space-y-2 pt-2">
          <p className="text-gray-600">
            <strong>{t('transcriptionLanguage.current')}</strong> {selectedLanguageName}
          </p>
          {selectedLanguage === 'auto' && (
            <div className="p-2 bg-yellow-50 border border-yellow-200 rounded text-yellow-800">
              <p className="font-medium">{t('transcriptionLanguage.autoWarning.title')}</p>
              <p className="mt-1">{t('transcriptionLanguage.autoWarning.body')}</p>
            </div>
          )}
          {selectedLanguage === 'auto-translate' && (
            <div className="p-2 bg-blue-50 border border-blue-200 rounded text-blue-800">
              <p className="font-medium">{t('transcriptionLanguage.translate.title')}</p>
              <p className="mt-1">{t('transcriptionLanguage.translate.body')}</p>
            </div>
          )}
          {!isAutoLanguage(selectedLanguage) && (
            <p className="text-gray-600">
              <Trans i18nKey="transcriptionLanguage.optimizedFor" values={{ language: selectedLanguageName }} components={{ strong: <strong /> }} />
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
