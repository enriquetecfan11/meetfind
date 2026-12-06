# Pantalla: Detalle de reunión (`/meeting-details?id=<id>`)

Diagrama de flujo: [pantalla-detalle-reunion.html](../diagramas/pantalla-detalle-reunion.html)

## Propósito

Ver la transcripción de una reunión guardada, generar, regenerar, editar y copiar su resumen, cambiar el título y retranscribir con otro idioma o modelo. Llega desde la barra lateral o, tras grabar, con `&source=recording` (dispara la generación automática del resumen si `isAutoSummary` está activo).

## Archivos

- `frontend/src/app/meeting-details/page.tsx` (carga datos: `MeetingDetailsContent`) y `page-content.tsx` (UI).
- `components/MeetingDetails/`: `TranscriptPanel`, `SummaryPanel`, `MeetingDetailsSplitView`, `TranscriptButtonGroup`, `SummaryGeneratorButtonGroup`, `SummaryUpdaterButtonGroup`, `RetranscribeDialog`.
- `components/AISummary/` (`BlockNoteSummaryView`), `components/BlockNoteEditor/`, `EditableTitle.tsx`.
- Hooks: `hooks/usePaginatedTranscripts.ts`, `hooks/meeting-details/{useMeetingData, useSummaryGeneration, useTemplates, useCopyOperations, useMeetingOperations}.ts`.
- Utilidades: `lib/summary-content.ts`, `lib/summary-language-preferences.ts`, `lib/blocknote-markdown.ts`.
- Rust: `api/api.rs`, `summary/{commands, service, processor, llm_client, template_commands}.rs`, `summary/summary_engine/`, `audio/retranscription.rs`, `database/repositories/`.

## Comandos Tauri que usa

- Datos: `api_get_meeting`, `api_get_meeting_metadata`, `api_get_meeting_transcripts` (paginado), `api_get_summary`, `api_save_meeting_title`, `api_save_meeting_summary`.
- Resumen: `api_process_transcript`, `api_cancel_summary`, `api_list_templates`, `api_get_model_config`, `api_save_model_config`, `api_get_api_key`, `get_ollama_models`, idioma (`api_get_meeting_summary_language`, `api_save_meeting_summary_language`, `api_get_meeting_detected_summary_language`, `api_save_meeting_detected_summary_language`, `api_detect_transcript_summary_language`).
- Otros: `open_meeting_folder`, `api_delete_meeting` (desde la barra lateral), `start_retranscription_command`, `cancel_retranscription_command`.

## Eventos Tauri

Escucha `retranscription-progress`, `retranscription-complete`, `retranscription-error` (en `RetranscribeDialog`) y `model-config-updated` (evento solo del frontend; lo emite y lo escucha). El progreso del resumen se obtiene **sondeando** `api_get_summary` (`useSummaryGeneration.ts`), no por eventos.

## Estado compartido

`ConfigContext` (`modelConfig`, `isAutoSummary`), `SidebarProvider` (`setCurrentMeeting`, `serverAddress`, lista de reuniones), `usePaginatedTranscripts` (estado local de la página). Estado de proceso del resumen persistido en la tabla `summary_processes`.

## Precauciones

- La clave del proveedor se lee en Rust desde SQLite; el frontend no la envía en la petición de resumen (`service.rs`). No exponerla en logs.
- Los proveedores cloud sacan la transcripción de la máquina; `Ollama`, `CustomOpenAI` y `BuiltInAI` pueden ser locales. No asumir que todo es local (`AGENTS.md`).
- Cancelar un resumen conserva el anterior (`result_backup` en `summary_processes`).
- La caché del resumen se invalida si cambian transcripción, plantilla, idioma o umbral de tokens (tests en `service.rs`).
- La generación automática llama a `get_ollama_models` y puede cambiar la configuración con `api_save_model_config` (`page.tsx`); revisar antes de tocar esa lógica.
- `components/AudioPlayer.tsx` y `hooks/useAudioPlayer.ts` existen pero no se importan: la pantalla actual no reproduce audio.
- `api_get_auto_generate_setting` se invoca en `ModelSettingsModal.tsx` pero no está registrado (ver [deuda técnica](../deuda-tecnica.md)).
- La retranscripción y la importación comparten la función beta `importAndRetranscribe`.
