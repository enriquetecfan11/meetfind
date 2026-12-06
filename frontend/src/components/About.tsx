import React, { useState, useEffect } from "react";
import { getVersion } from '@tauri-apps/api/app';
import Image from 'next/image';
import { useTranslation } from 'react-i18next'

export function About() {
  const { t } = useTranslation();
    const [currentVersion, setCurrentVersion] = useState<string>('0.5.0');

    useEffect(() => {
        getVersion().then(setCurrentVersion).catch(console.error);
    }, []);

    return (
        <div className="p-4 space-y-4 h-[80vh] overflow-y-auto">
            <div className="text-center">
                <div className="mb-3">
                    <Image
                        src="icon_128x128.png"
                        alt={t('about.meetFindLogo')}
                        width={64}
                        height={64}
                        className="mx-auto"
                    />
                </div>
                <span className="text-sm text-gray-500"> v{currentVersion}</span>
                <p className="text-medium text-gray-600 mt-1">
                    {t('about.realTimeNotesAndSummaries')}
                </p>
            </div>

            <div className="space-y-3">
                <h2 className="text-base font-semibold text-gray-800">{t('about.whatMakesMeetFindDifferent')}</h2>
                <div className="grid grid-cols-2 gap-2">
                    <div className="bg-gray-50 rounded p-3">
                        <h3 className="font-bold text-sm text-gray-900 mb-1">{t('about.privacyFirst')}</h3>
                        <p className="text-xs text-gray-600 leading-relaxed">{t('about.recordingAndTranscriptionRunOn')}</p>
                    </div>
                    <div className="bg-gray-50 rounded p-3">
                        <h3 className="font-bold text-sm text-gray-900 mb-1">{t('about.useAnyModel')}</h3>
                        <p className="text-xs text-gray-600 leading-relaxed">{t('about.useALocalModelOr')}</p>
                    </div>
                    <div className="bg-gray-50 rounded p-3">
                        <h3 className="font-bold text-sm text-gray-900 mb-1">{t('about.costSmart')}</h3>
                        <p className="text-xs text-gray-600 leading-relaxed">{t('about.avoidPayPerMinuteBills')}</p>
                    </div>
                    <div className="bg-gray-50 rounded p-3">
                        <h3 className="font-bold text-sm text-gray-900 mb-1">{t('about.worksEverywhere')}</h3>
                        <p className="text-xs text-gray-600 leading-relaxed">{t('about.googleMeetZoomTeamsOnline')}</p>
                    </div>
                </div>
            </div>

            <div className="pt-2 border-t border-gray-200 text-center">
                <p className="text-xs text-gray-400">
                    {t('about.mitLicensedBasedOnMeet')}
                </p>
            </div>
        </div>
    )
}
