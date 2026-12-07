'use client';

import { useState, useEffect } from 'react';
import { RecordingControls } from '@/components/RecordingControls';
import { useSidebar } from '@/components/Sidebar/SidebarProvider';
import { usePermissionCheck } from '@/hooks/usePermissionCheck';
import { useRecordingState, RecordingStatus } from '@/contexts/RecordingStateContext';
import { useTranscripts } from '@/contexts/TranscriptContext';
import { useConfig } from '@/contexts/ConfigContext';
import { StatusOverlays } from '@/app/_components/StatusOverlays';
import { SettingsModals } from './_components/SettingsModal';
import { TranscriptPanel } from './_components/TranscriptPanel';
import { useModalState } from '@/hooks/useModalState';
import { useRecordingStateSync } from '@/hooks/useRecordingStateSync';
import { useRecordingStart } from '@/hooks/useRecordingStart';
import { useRecordingStop } from '@/hooks/useRecordingStop';
import { useTranscriptRecovery } from '@/hooks/useTranscriptRecovery';
import { TranscriptRecovery } from '@/components/TranscriptRecovery';
import { indexedDBService } from '@/services/indexedDBService';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next'
import { Lock, Upload } from 'lucide-react';
import { DecorativeWave } from '@/components/DecorativeWave';
import { Button } from '@/components/ui/button';
import { PermissionWarning } from '@/components/PermissionWarning';
import { RecordingStatusBar } from '@/components/RecordingStatusBar';
import { useImportDialog } from '@/contexts/ImportDialogContext';
import { useIsLinux } from '@/hooks/usePlatform';
import { RecentMeetings } from './_components/RecentMeetings';

export default function Home() {
  const { t } = useTranslation();
  // Local page state (not moved to contexts)
  const [isRecording, setIsRecordingState] = useState(false);
  const [barHeights, setBarHeights] = useState<string[]>(() => Array(24).fill('6px'));
  const [showRecoveryDialog, setShowRecoveryDialog] = useState(false);

  // Use contexts for state management
  const { meetingTitle, transcripts } = useTranscripts();
  const { transcriptModelConfig, selectedDevices, betaFeatures } = useConfig();
  const { openImportDialog } = useImportDialog();
  const isLinux = useIsLinux();
  const recordingState = useRecordingState();

  // Extract status from global state
  const { status, isStopping, isProcessing, isSaving } = recordingState;

  // Hooks
  const { hasMicrophone, hasSystemAudio, isChecking, checkPermissions } = usePermissionCheck();
  const { setIsMeetingActive, refetchMeetings } = useSidebar();
  const { modals, messages, showModal, hideModal } = useModalState(transcriptModelConfig);
  const { isRecordingDisabled, setIsRecordingDisabled } = useRecordingStateSync(isRecording, setIsRecordingState, setIsMeetingActive);
  const { handleRecordingStart } = useRecordingStart(isRecording, setIsRecordingState, showModal);

  // Get handleRecordingStop function and setIsStopping (state comes from global context)
  const { handleRecordingStop, setIsStopping } = useRecordingStop(
    setIsRecordingState,
    setIsRecordingDisabled
  );

  // Recovery hook
  const {
    recoverableMeetings,
    isLoading: isLoadingRecovery,
    isRecovering,
    checkForRecoverableTranscripts,
    recoverMeeting,
    loadMeetingTranscripts,
    deleteRecoverableMeeting
  } = useTranscriptRecovery();

  const router = useRouter();

  // Startup recovery check
  useEffect(() => {
    const performStartupChecks = async () => {
      try {
        // Skip recovery check if currently recording or processing stop
        // This prevents the recovery dialog from showing when:
        if (recordingState.isRecording ||
          status === RecordingStatus.STOPPING ||
          status === RecordingStatus.PROCESSING_TRANSCRIPTS ||
          status === RecordingStatus.SAVING) {
          console.log('Skipping recovery check - recording in progress or processing');
          return;
        }

        // 1. Clean up old meetings (7+ days)
        try {
          await indexedDBService.deleteOldMeetings(7);
        } catch (error) {
          console.warn('⚠️ Failed to clean up old meetings:', error);
        }

        // 2. Clean up saved meetings (24+ hours after save)
        try {
          await indexedDBService.deleteSavedMeetings(24);
        } catch (error) {
          console.warn('⚠️ Failed to clean up saved meetings:', error);
        }

        // 3. Always check for recoverable meetings on startup
        // Don't skip based on sessionStorage - we need to check every time
        await checkForRecoverableTranscripts();
      } catch (error) {
        console.error('Failed to perform startup checks:', error);
      }
    };

    performStartupChecks();
  }, [checkForRecoverableTranscripts, recordingState.isRecording, status]);

  // Watch for recoverable meetings changes and show dialog once per session
  useEffect(() => {
    // Only show dialog if we have meetings and haven't shown it yet this session
    if (recoverableMeetings.length > 0) {
      const shownThisSession = sessionStorage.getItem('recovery_dialog_shown');
      if (!shownThisSession) {
        setShowRecoveryDialog(true);
        sessionStorage.setItem('recovery_dialog_shown', 'true');
      }
    }
  }, [recoverableMeetings]);

  // Handle recovery with toast notifications and navigation
  const handleRecovery = async (meetingId: string) => {
    try {
      const result = await recoverMeeting(meetingId);

      if (result.success) {
        toast.success(t('home.recovery.success'), {
          description: result.audioRecoveryStatus?.status === 'success'
            ? t('home.recovery.withAudio')
            : t('home.recovery.withoutAudio'),
          action: result.meetingId ? {
            label: t('home.recovery.viewMeeting'),
            onClick: () => {
              router.push(`/meeting-details?id=${result.meetingId}`);
            }
          } : undefined,
          duration: 10000,
        });

        // Refresh sidebar to show the newly recovered meeting
        await refetchMeetings();

        // If no more recoverable meetings, clear session flag so dialog can show again
        if (recoverableMeetings.length === 0) {
          sessionStorage.removeItem('recovery_dialog_shown');
        }

        // Auto-navigate after a short delay
        if (result.meetingId) {
          setTimeout(() => {
            router.push(`/meeting-details?id=${result.meetingId}`);
          }, 2000);
        }
      }
    } catch (error) {
      toast.error(t('home.recovery.failed'), {
        description: error instanceof Error ? error.message : t('common.unknownError'),
      });
      throw error;
    }
  };

  // Handle dialog close - clear session flag if no meetings left
  const handleDialogClose = () => {
    setShowRecoveryDialog(false);
    // If user closes dialog and there are no more meetings, clear the flag
    // This allows the dialog to show again next session if new meetings appear
    if (recoverableMeetings.length === 0) {
      sessionStorage.removeItem('recovery_dialog_shown');
    }
  };

  // Decorative waveform: it does not reflect the real audio level.
  useEffect(() => {
    if (recordingState.isRecording) {
      const interval = setInterval(() => {
        setBarHeights(prev => prev.map(() => Math.random() * 20 + 6 + 'px'));
      }, 300);

      return () => clearInterval(interval);
    }
  }, [recordingState.isRecording]);

  // Computed values using global status
  const isProcessingStop = status === RecordingStatus.PROCESSING_TRANSCRIPTS || isProcessing;

  // The live view replaces the home screen while there is something to show.
  const showSession = recordingState.isRecording ||
    isProcessingStop ||
    status === RecordingStatus.STOPPING ||
    status === RecordingStatus.SAVING ||
    transcripts.length > 0;
  const showControls = (hasMicrophone || isRecording) &&
    status !== RecordingStatus.PROCESSING_TRANSCRIPTS &&
    status !== RecordingStatus.SAVING;

  const isLocalTranscription = transcriptModelConfig.provider === 'parakeet' ||
    transcriptModelConfig.provider === 'localWhisper';

  // RecordingControls holds state and event listeners: the elements around it
  // keep their position in the tree so it is not remounted between both views.
  return (
    <div className={`relative flex h-screen flex-col bg-background ${showSession ? 'overflow-hidden' : 'overflow-y-auto custom-scrollbar'}`}>
      {/* All Modals supported*/}
      <SettingsModals
        modals={modals}
        messages={messages}
        onClose={hideModal}
      />

      {/* Recovery Dialog */}
      <TranscriptRecovery
        isOpen={showRecoveryDialog}
        onClose={handleDialogClose}
        recoverableMeetings={recoverableMeetings}
        onRecover={handleRecovery}
        onDelete={deleteRecoverableMeeting}
        onLoadPreview={loadMeetingTranscripts}
      />
      <div className={showSession ? 'flex min-h-0 flex-1 flex-col' : 'mx-auto w-full max-w-2xl shrink-0 px-6 pb-8 pt-14'}>
        {showSession ? (
          <>
            {recordingState.isRecording && (
              <RecordingStatusBar isPaused={recordingState.isPaused} />
            )}
            <div className="flex min-h-0 flex-1">
              <TranscriptPanel
                isProcessingStop={isProcessingStop}
                isStopping={isStopping}
                showModal={showModal}
              />
            </div>
          </>
        ) : (
          <header>
            <h1 className="text-[28px] font-semibold leading-tight tracking-tight">{t('home.welcome')}</h1>
            <p className="mt-2 text-[15px] text-muted-foreground">{t('home.subtitle')}</p>
            {!isChecking && !isLinux && (
              <div className="mt-4">
                <PermissionWarning
                  hasMicrophone={hasMicrophone}
                  hasSystemAudio={hasSystemAudio}
                  onRecheck={checkPermissions}
                  isRechecking={isChecking}
                />
              </div>
            )}
          </header>
        )}
      </div>

      {/* Dock: central card on the home screen, bottom bar during a session */}
      <div className={showSession
        ? 'flex shrink-0 justify-center border-t border-border/60 px-4 py-4'
        : 'mx-auto w-full max-w-2xl shrink-0 px-6'}>
        <div className={showSession
          ? 'flex flex-col items-center'
          : 'surface-card flex flex-col items-center gap-5 px-6 py-10 text-center'}>
          {!showSession && (
            <div>
              <DecorativeWave />
              <h2 className="mt-5 text-lg font-semibold tracking-tight">{t('home.startTitle')}</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">{t('home.startHint')}</p>
            </div>
          )}

          {/* Only with microphone permission or while recording, and not while saving */}
          {showControls && (
            <RecordingControls
              isRecording={recordingState.isRecording}
              onRecordingStop={(callApi = true) => handleRecordingStop(callApi)}
              onRecordingStart={handleRecordingStart}
              onTranscriptReceived={() => { }} // Not actually used by RecordingControls
              onStopInitiated={() => setIsStopping(true)}
              barHeights={barHeights}
              isRecordingDisabled={isRecordingDisabled}
              isParentProcessing={isProcessingStop}
              selectedDevices={selectedDevices}
              meetingName={meetingTitle}
            />
          )}

          {!showSession && betaFeatures.importAndRetranscribe && (
            <Button variant="outline" onClick={() => openImportDialog()}>
              <Upload />
              {t('sidebar.importAudio')}
            </Button>
          )}

          {!showSession && isLocalTranscription && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Lock aria-hidden="true" className="h-3 w-3" />
              {t('home.localProcessing')}
            </p>
          )}
        </div>
      </div>

      {!showSession && <RecentMeetings />}

      {/* Status Overlays - Processing and Saving */}
      <StatusOverlays
        isProcessing={status === RecordingStatus.PROCESSING_TRANSCRIPTS && !recordingState.isRecording}
        isSaving={status === RecordingStatus.SAVING}
      />
    </div>
  );
}
