# Deuda técnica

Restos heredados y partes sin uso detectados **por lectura estática** del código en el commit `8b6b748`. Nada de esto se ha ejecutado ni borrado. "Sin referencias" significa que una búsqueda de texto en `frontend/src` (y en `src-tauri/src` cuando se indica) no encontró usos; un uso dinámico no verificado podría existir.

## Eventos sin pareja

- `model-config-updated` se emite solo desde el frontend (correcto).
- **Emitidos por Rust sin oyente en el frontend**: `database-initialized`, `first-launch-detected`, `import-warning`, `model-loading-started|completed|failed` (Whisper), `parakeet-model-loading-started|completed|failed`, `recording-error`, `recording-saved`, `system-audio-started`, `system-audio-stopped`, `transcript-chunk-loss-detected`, `transcription-queue-complete`, `transcription-warning`.

## Código Rust sin uso o no compilado

- `audio/system_audio_types.ts`: archivo TypeScript dentro del árbol Rust; sin referencias.
- `ffmpeg_mixer.rs`: el pipeline solo usa `RNNOISE_APPLY_ENABLED` de este módulo; `FFmpegAudioMixer` se reexporta en `audio/mod.rs` pero no se encontró uso fuera del módulo.
- Dos monitores de nivel de audio (`level_monitor.rs`, `simple_level_monitor.rs`) que emiten el mismo evento.
- `tauri.windows.conf.json`, `frontend/src-tauri/examples/pulse_stress.rs`: propósito **no verificado**.

### Comandos registrados sin referencias en `frontend/src` (41)

- Procesamiento paralelo de Whisper (11): `initialize_parallel_processor`, `start_parallel_processing`, `pause_parallel_processing`, `resume_parallel_processing`, `stop_parallel_processing`, `get_parallel_processing_status`, `get_system_resources`, `check_resource_constraints`, `calculate_optimal_workers`, `prepare_audio_chunks`, `test_parallel_processing_setup`.
- Notificaciones (11): `request_notification_permission`, `show_notification`, `show_test_notification`, `is_dnd_active`, `get_system_dnd_status`, `set_manual_dnd`, `set_notification_consent`, `clear_notifications`, `is_notification_system_ready`, `initialize_notification_manager_manual`, `test_notification_with_auto_consent`, `get_notification_stats`.
- Audio del sistema y permisos (8): `start_system_audio_capture_command`, `list_system_audio_devices_command`, `check_system_audio_permissions_command`, `start_system_audio_monitoring`, `stop_system_audio_monitoring`, `get_system_audio_monitoring_status`, `check_screen_recording_permission_command`, `request_screen_recording_permission_command`.
- Otros: `is_audio_level_monitoring`, `is_recording_paused`, `get_ollama_model_context`, `api_get_template_details`, `api_validate_template`, `select_recording_folder`, `get_available_audio_backends`, `reset_onboarding_status_cmd`, `is_retranscription_in_progress_command`, `is_import_in_progress_command`.

## Frontend sin importadores

Archivos de `frontend/src` que ningún otro archivo importa (búsqueda estática): `config/api.ts`, `constants/modelDefaults.ts`, `components/AudioPlayer.tsx`, `components/ConsoleToggle.tsx`, `components/CustomDialog.tsx`, `components/ModelDownloadProgress.tsx`, `components/BluetoothPlaybackWarning.tsx`, `components/DatabaseImport/LegacyDatabaseImport.tsx`, `components/MainNav/index.tsx`, `components/AISummary/index.tsx`, `components/BlockNoteEditor/BasicBlockNoteTest.tsx`, `components/molecules/form-components/*` (3), `components/ui/progress.tsx`, `components/ui/sheet.tsx`, `hooks/useProcessingProgress.ts`, `hooks/useAudioPlayer.ts`, `hooks/useNavigation.ts`, `hooks/meeting-details/useModelConfiguration.ts`.

Consecuencia: no hay reproductor de audio en la UI ni selector de consola visibles aunque existen `read_audio_file`, `show_console` y similares.

## Rutas

- `frontend/src/app/` contiene `metadata.ts` y `metadata.tsx`; `layout.tsx` tiene el `export { metadata }` comentado.

## Base de datos

- Columnas de `settings` sin uso aparente: `whisperModel`, `geminiApiKey` (no existe proveedor Gemini en `LLMProvider`; `ConfigContext.tsx` lo menciona). Columnas de `transcript_settings`: `whisperApiKey`, `deepgramApiKey`, `elevenLabsApiKey` (`audio/devices/configuration.rs` y `database/models.rs` las mencionan; uso real **no verificado**).
- Columnas heredadas en `transcripts`: `summary`, `action_items`, `key_points`; uso **no verificado**.

## Pruebas

- `bun test` desde `frontend/`: 28 pasan y 9 fallan (a 2026-12-07). `tests/hooks/meeting-details-refresh.test.tsx` y `summary-generation.test.tsx` importan `src/lib/analytics`, que ya no existe; `device-selection` y `recording-controls-stop` fallan también por separado (causa **no verificada**); `summary-language-preferences` solo falla al ejecutar toda la batería.

## Configuración y empaquetado

- `frontend/package.json` declara `"main": "electron/main.js"` y el script `export` (`next export`), pero no existe `frontend/electron/`.
- Los scripts `tauri:dev:cpu` y `tauri:build:cpu` son idénticos a `tauri dev` / `tauri build`.
- URL del repositorio inconsistente: `Cargo.toml` usa `.../meet-find`, `tauri.conf.json` (`homepage`) y el remoto git usan `.../meetfind`; la pantalla de feedback enlaza a `.../meet-find/issues`.
- La documentación interna (`audio/mod.rs`, `recording_manager.rs`) conserva comentarios del proyecto de origen ("ported from feat/audio-device-handling", nombres de autores).

## Intencional, no es deuda

- `migration.rs` (copia de datos de Meetily al nuevo identificador) es una migración deliberada.
- Analítica, telemetría, actualizaciones automáticas y licencias se eliminaron a propósito; no reintroducir (`AGENTS.md`).
