# Pantalla: Inicio / grabación (`/`)

Diagrama de flujo: [pantalla-inicio.html](../diagramas/pantalla-inicio.html) · Diagramas relacionados: [secuencia](../diagramas/grabacion-secuencia.html), [flujo de datos](../diagramas/grabacion-flujo-datos.html), [ciclo de vida](../diagramas/grabacion-ciclo-vida.html).

## Propósito

Grabar una reunión (micrófono + audio del sistema), ver la transcripción en directo, pararla y guardar la reunión. También ofrece recuperar transcripciones tras un cierre inesperado e importar un audio existente (arrastrar un archivo; función beta activada por defecto).

## Disposición

- **Sin sesión:** bienvenida, aviso de permisos, tarjeta para iniciar grabación o importar audio y las 5 últimas reuniones (`_components/RecentMeetings.tsx`).
- **Con sesión** (grabando, procesando o con transcripción en pantalla): temporizador (`RecordingStatusBar`), transcripción y barra inferior de controles. La onda es decorativa: no refleja el nivel real de audio.
- La tarjeta lleva una onda estática (`DecorativeWave`) y, solo si el proveedor es Parakeet o Whisper local, el aviso "Transcripción local en tu equipo" (no se refiere a los resúmenes).
- Los estados vacíos usan `EmptyHint`.
- `RecordingControls` conserva su posición en el árbol al cambiar de vista para no perder estado ni listeners.
- La barra lateral (240 px, desplegada por defecto) tiene buscador, reuniones, ajustes y comentarios. "Nueva grabación" solo aparece fuera de `/`.

## Archivos

- Pantalla: `frontend/src/app/page.tsx` (componente `Home`) y `frontend/src/app/_components/` (`TranscriptPanel`, `SettingsModal`, `StatusOverlays`).
- Controles: `components/RecordingControls.tsx`, `DeviceSelection.tsx`, `AudioLevelMeter.tsx`, `TranscriptView.tsx`, `VirtualizedTranscriptView.tsx`, `RecordingStatusBar.tsx`.
- Hooks: `hooks/useRecordingStart.ts`, `useRecordingStop.ts`, `useRecordingStateSync.ts`, `useModalState.ts`, `usePermissionCheck.ts`, `useTranscriptRecovery.ts`, `useImportAudio.ts`, `useTranscriptStreaming.ts`.
- Servicios: `services/recordingService.ts`, `transcriptService.ts`, `storageService.ts`, `indexedDBService.ts`.
- Recuperación: `components/TranscriptRecovery/`. Importación: `components/ImportAudio/` (montado desde `layout.tsx`).
- Rust: `audio/recording_commands.rs`, `recording_manager.rs`, `pipeline.rs`, `transcription/worker.rs`, `recording_saver.rs`, `incremental_saver.rs`, `import.rs`, `tray.rs`.

## Comandos Tauri que usa

`get_recording_state`, `is_recording`, `start_recording`, `start_recording_with_devices_and_meeting`, `stop_recording`, `pause_recording`, `resume_recording`, `get_transcript_history`, `get_transcription_status`, `get_recording_meeting_name`, `get_meeting_folder_path`, `get_audio_devices`, `start_audio_level_monitoring`, `stop_audio_level_monitoring`, `api_get_transcript_config`, motores de transcripción (`whisper_*`, `parakeet_*` para comprobar modelo listo), `api_save_transcript` (vía `storageService.saveMeeting`), `api_get_meeting`, `has_audio_checkpoints`, `recover_audio_from_checkpoints`, `cleanup_checkpoints`, importación (`select_and_validate_audio_command`, `validate_audio_file_command`, `start_import_audio_command`, `cancel_import_command`) y `open_system_settings` (macOS, permisos).

## Eventos Tauri

Escucha: `recording-starting`, `recording-started`, `recording-paused`, `recording-resumed`, `recording-shutdown-progress`, `recording-stopped`, `recording-stop-complete`, `transcript-update`, `speech-detected`, `transcription-error`, `mic-unavailable`, `mic-device-switched`, `mic-swap-failed`, `mic-recovery-exhausted`, `linux-audio-notice`, `audio-levels`, `model-download-complete`, `parakeet-model-download-complete`, `import-progress`, `import-complete`, `import-error`, `tauri://drag-enter|drag-leave|drag-drop`.

## Estado compartido

- `RecordingStateContext` (`contexts/RecordingStateContext.tsx`): `isRecording`, `isPaused`, `status` (`idle → starting → recording → stopping → processing → saving → completed | error`). Sincroniza con Rust al montar y cada 500 ms mientras graba (`get_recording_state`).
- `TranscriptContext`: transcripción en curso, título de la reunión, guardado incremental en IndexedDB (`MeetFindRecoveryDB`).
- `ConfigContext`: dispositivos seleccionados, configuración de transcripción, modelos.
- `SidebarProvider`: `isMeetingActive`, refresco de la lista de reuniones.
- `sessionStorage`: `last_recording_folder_path`, `last_recording_meeting_name`, `indexeddb_current_meeting_id`, `recovery_dialog_shown`.

## Flujo resumido

1. Al montar: comprueba reuniones recuperables (borra de IndexedDB las de más de 7 días y las ya guardadas hace más de 24 h) y muestra el diálogo de recuperación una vez por sesión.
2. Iniciar: valida que haya modelo de transcripción listo y permisos, invoca `start_recording_with_devices_and_meeting`. Rust emite `recording-starting` y `recording-started`.
3. Grabando: Rust emite `transcript-update`; el frontend los muestra y los guarda en IndexedDB.
4. Parar: Rust emite `recording-shutdown-progress` (`stopping_audio`, `processing_transcripts`, `unloading_model`, `finalizing`, `complete`) y `recording-stopped` con `folder_path` y `meeting_name`.
5. El frontend espera la cola de transcripción y guarda la reunión en SQLite con `storageService.saveMeeting` (**Rust no guarda en la base**), marca la reunión en IndexedDB y navega a `/meeting-details?id=<id>&source=recording`.

## Precauciones

- Se conservan las dos salidas de audio: la grabación recibe audio mezclado; la transcripción recibe solo voz seleccionada por VAD. No cambiar una sin comprobar la otra (`AGENTS.md`).
- No bloquear callbacks de audio ni tareas async con trabajo costoso; en rutas calientes usar `perf_debug!()` / `perf_trace!()`.
- La parada espera a toda la cola de transcripción (límite de 10 minutos en Rust); el frontend tiene además su propio sondeo con límite.
- Iniciar desde la bandeja no usa eventos: `tray.rs` guarda `autoStartRecording` en `sessionStorage` y recarga `/`; `useRecordingStart.ts` lo consume. Probado a mano en macOS. **No verificado** el caso sin modelo de transcripción: por lectura, la bandeja se quedaría en "Iniciando".
- `app/layout.tsx` muestra un indicador de carga hasta que responde `get_onboarding_status`; `app/error.tsx` recoge los errores de render de las páginas (no los del propio layout ni de la barra lateral).
- Parar desde la bandeja emite `recording-stop-complete` desde `tray.rs`; el frontend lo trata en `RecordingPostProcessingProvider`.
- Tras `recording-stopped` hay una carrera protegida con una promesa (`recordingStoppedDataRef`) para que `sessionStorage` esté escrito antes de guardar; no quitarla.
- La importación por arrastre solo está activa si `betaFeatures.importAndRetranscribe` (en `localStorage`) es `true`.
- **No verificado**: comportamiento exacto de `start_recording` frente a `start_recording_with_devices_and_meeting` en `services/recordingService.ts` (el segundo es el usado con dispositivos y nombre).
