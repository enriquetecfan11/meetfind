# Pantalla: Ajustes (`/settings`)

Diagrama de flujo: [pantalla-ajustes.html](../diagramas/pantalla-ajustes.html)

## Propósito

Configurar idioma de la interfaz, notificaciones, carpetas, grabación (carpeta, dispositivos, backend de audio), modelos de transcripción (Whisper/Parakeet), proveedor y modelo de resumen, y funciones beta.

## Archivos

`frontend/src/app/settings/page.tsx` con cinco pestañas (`general`, `recording`, `Transcriptionmodels`, `summaryModels`, `beta`):

| Pestaña | Componente | Notas |
| --- | --- | --- |
| General | `PreferenceSettings.tsx` (+ `UiLanguageSettings.tsx`) | Idioma de UI, notificaciones, abrir carpetas de base de datos, modelos y grabaciones |
| Recording | `RecordingSettings.tsx` (+ `AudioBackendSelector.tsx`) | Carpeta de grabaciones, guardar audio, aviso al grabar |
| Transcripción | `TranscriptSettings.tsx`, `WhisperModelManager.tsx`, `ParakeetModelManager.tsx` | Descarga, carga y borrado de modelos |
| Resumen | `SummaryModelSettings.tsx`, `ModelSettingsModal.tsx`, `BuiltInModelManager.tsx`, `SummaryLanguageSettings.tsx` | Proveedor, modelo, claves, endpoint Ollama y OpenAI personalizado |
| Beta | `BetaSettings.tsx` + `types/betaFeatures.ts` | `importAndRetranscribe` (activo por defecto, en `localStorage`) |

Rust: `api/api.rs`, `audio/recording_preferences.rs`, `whisper_engine/commands.rs`, `parakeet_engine/commands.rs`, `summary/summary_engine/commands.rs`, `ollama/`, `openai/`, `anthropic/`, `groq/`, `openrouter/`, `notifications/`, `i18n.rs`.

## Comandos Tauri que usa

- General: `set_ui_language`, `get_notification_settings`, `set_notification_settings`, `open_database_folder`, `open_models_folder`, `open_recordings_folder`, `get_database_directory`.
- Recording: `get_recording_preferences`, `set_recording_preferences`, `get_default_recordings_folder_path`, `get_current_audio_backend`, `get_audio_backend_info`, `set_audio_backend`, `get_audio_devices`, `start_audio_level_monitoring`, `stop_audio_level_monitoring`.
- Transcripción: `api_get_transcript_config`, `api_save_transcript_config`, `api_get_transcript_api_key`, `whisper_*` (init, listar, descargar, cancelar, cargar, borrar corrupto), `parakeet_*` (ídem + `parakeet_retry_download`), `open_parakeet_models_folder`, `set_language_preference`.
- Resumen: `api_get_model_config`, `api_save_model_config`, `api_get_api_key`, `api_get_custom_openai_config`, `api_save_custom_openai_config`, `api_test_custom_openai_connection`, `get_ollama_models`, `pull_ollama_model`, `delete_ollama_model`, `get_openai_models`, `get_anthropic_models`, `get_groq_models`, `get_openrouter_models`, `builtin_ai_list_models`, `builtin_ai_download_model`, `builtin_ai_cancel_download`, `builtin_ai_delete_model`, `open_external_url`.

## Eventos Tauri

Escucha: `model-download-progress|complete|error` (Whisper), `parakeet-model-download-progress|complete|error`, `ollama-model-download-progress|complete|error` (contexto `OllamaDownloadContext`), `builtin-ai-download-progress`, `audio-levels` (medidor de dispositivos), `model-config-updated`. Emite `model-config-updated` al guardar el modelo de resumen.

## Estado compartido

`ConfigContext` (configuración de transcripción y de resumen, dispositivos, notificaciones, idioma preferido), `OllamaDownloadContext`, `DownloadProgressToastProvider` (descargas en segundo plano). Persistencia: SQLite (`settings`, `transcript_settings`), `preferences.json`, `recording_preferences.json`, `notifications.json`, `localStorage` (`betaFeatures`, `providerModelMap`).

## Precauciones

- Las claves API se guardan en SQLite (tabla `settings`) en claro; **no verificado** si hay cifrado. No registrarlas en logs ni mostrarlas sin acción del usuario.
- El idioma de la interfaz se sincroniza con Rust mediante `set_ui_language` (bandeja y notificaciones se traducen en `i18n.rs`).
- Mantener paridad de `en.json` y `es.json` (hay test `tests/lib/i18n-locales.test.ts`).
- La CSP solo permite conectar a `localhost:11434`, `localhost:8178` y `api.ollama.ai` desde el navegador; los proveedores cloud se llaman desde Rust.
- Un modelo corrupto se borra con `*_delete_corrupted_model`; las descargas pueden cancelarse y reintentarse.
- `ConsoleToggle.tsx` (mostrar/ocultar consola) y `AudioBackendSelector` están en el árbol de componentes; `ConsoleToggle` no se importa en ninguna pantalla (ver deuda técnica).
- La pestaña de transcripción no ofrece proveedores cloud: `validate_transcription_model_ready` solo admite `localWhisper` y `parakeet`.
