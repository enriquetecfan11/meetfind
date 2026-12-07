# Arquitectura de Meet Find

Documento derivado de la lectura del código en el commit `8b6b748`. Lo que no se pudo comprobar leyendo el código se marca como **no verificado**.

Diagrama asociado: [Arquitectura general](diagramas/arquitectura-general.html) · [Mapa de comandos y eventos](diagramas/comandos-y-eventos.html).

## Visión general

Meet Find es una aplicación de escritorio Tauri 2 sin servicio backend propio (`AGENTS.md`). Tiene dos mitades dentro del mismo proceso, más dos binarios externos empaquetados:

| Pieza | Dónde vive | Qué hace |
| --- | --- | --- |
| Frontend | `frontend/src/` (Next.js + React, exportado estático a `frontend/out`) | Pantallas, estado de UI, i18n. Llama a Rust con `invoke` y escucha eventos. |
| Núcleo Rust | `frontend/src-tauri/src/` (crate `app_lib`, binario `meet-find`) | Captura de audio, mezcla, VAD, transcripción, persistencia, resúmenes, bandeja del sistema, notificaciones. |
| `llama-helper` | `llama-helper/` (miembro del workspace) | Proceso auxiliar que ejecuta el modelo GGUF del resumen "integrado". Se declara en `externalBin` de `tauri.conf.json`. |
| `ffmpeg` | `frontend/src-tauri/binaries/ffmpeg-<triple>` (no versionado) | Se declara en `externalBin`. Lo usa Rust para unir los checkpoints de audio en `audio.mp4`. |

`tauri.conf.json` fija `frontendDist: ../out`, `devUrl: http://localhost:3118` y una CSP que solo permite conectar a `localhost:11434` (Ollama), `localhost:8178` y `api.ollama.ai`. La ventana principal se **oculta** al cerrarla (queda en la bandeja): `lib.rs` captura `CloseRequested`.

## Frontend

- **Rutas** (`frontend/src/app/`): `/` (grabación), `/meeting-details`, `/settings`, `/feedback`. El onboarding no es una ruta: `layout.tsx` lo renderiza en lugar de la app mientras `get_onboarding_status` no devuelva `completed`.
- **Proveedores** (anidados en `layout.tsx`): `I18nProvider` → `RecordingStateProvider` → `TranscriptProvider` → `ConfigProvider` → `OllamaDownloadProvider` → `OnboardingProvider` → `SidebarProvider` → `TooltipProvider` → `RecordingPostProcessingProvider` → `ImportDialogProvider`.
- **Tema** (paleta en `assets/meetfind-colors.md`): claro y oscuro según el sistema, sin selector en la app. Los tokens de shadcn están en `app/globals.css`; `frontend/theme.js` redefine las clases `gray`, `blue` (acento Mint), `white` (superficie) y los tonos de estado sobre variables CSS. Tipografía Inter. El símbolo de marca es `components/BrandMark.tsx`.
- **Servicios** (`frontend/src/services/`): `recordingService`, `transcriptService`, `storageService`, `configService`, `indexedDBService`. Envuelven `invoke` y `listen`.
- **Persistencia en el navegador**: `indexedDBService` guarda transcripciones en la base `MeetFindRecoveryDB` para recuperación tras un cierre inesperado; `sessionStorage` y `localStorage` guardan claves auxiliares (carpeta de la última grabación, `betaFeatures`, etc.). Preferencias de UI en `preferences.json` vía `plugin-store`.
- **Comunicación**: el frontend nunca habla con Ollama ni proveedores cloud directamente para resumir; lo hace el núcleo Rust. Sí existen llamadas de la UI para listar modelos a través de comandos Tauri (`get_ollama_models`, `get_openai_models`, etc.).

## Núcleo Rust

Módulos declarados en `lib.rs`: `api`, `audio`, `config`, `console_utils`, `database`, `i18n`, `notifications`, `migration`, `ollama`, `onboarding`, `openai`, `anthropic`, `groq`, `openrouter`, `parakeet_engine`, `state`, `summary`, `tray`, `utils`, `whisper_engine`.

`lib.rs::run()` registra plugins (single-instance, notification, store, log, dialog, process), estado gestionado (procesador paralelo de Whisper, gestor de notificaciones, estado de audio del sistema, gestor de modelos del resumen) y **168 comandos** en `generate_handler!`. En `setup`: migración de datos heredados, logger, idioma de UI, bandeja, notificaciones, motores Whisper y Parakeet, gestor de modelos de resumen, base de datos y plantillas.

### Audio (`audio/`)

Flujo, de captura a guardado (detallado en [Grabación: secuencia](diagramas/grabacion-secuencia.html) y [flujo de datos](diagramas/grabacion-flujo-datos.html)):

1. **Captura** (`capture/`, `stream.rs`, `devices/`): micrófono y audio del sistema por separado. Backends: Core Audio en macOS (`core_audio.rs`), PulseAudio en Linux (`pulse_linux.rs`), `cpal` en el resto. Windows (WASAPI): **no verificado** el detalle exacto del backend.
2. **Pipeline** (`pipeline.rs`): resamplea a 48 kHz, normaliza el micrófono, mezcla micrófono + sistema y produce dos salidas:
   - audio mezclado → `RecordingSaver` (grabación);
   - segmentos de voz seleccionados por VAD (`vad.rs`, cierre de segmento tras 500 ms de silencio, `VAD_REDEMPTION_TIME_MS`) a 16 kHz → transcripción.
3. **Transcripción** (`transcription/`): `worker.rs` consume los segmentos y emite `transcript-update`. El motor es `TranscriptionEngine` (Whisper o Parakeet; el proveedor viene de `transcript_settings`).
4. **Guardado** (`recording_saver.rs`, `incremental_saver.rs`): checkpoints de 30 s `audio_chunk_NNN.mp4` en `<carpeta>/.checkpoints/`, unidos al parar en `audio.mp4` con ffmpeg; además `metadata.json` y `transcripts.json` (escritura atómica con archivo temporal).
5. **Parada** (`recording_commands.rs::stop_recording`): emite `recording-shutdown-progress` con etapas `stopping_audio` → `processing_transcripts` → `unloading_model` → `finalizing` → `complete`, espera a la cola de transcripción (límite de 10 min), descarga el modelo y guarda. **Rust no escribe la reunión en SQLite**: lo hace el frontend (`storageService.saveMeeting`) tras recibir `recording-stopped`.

Otros: `import.rs` (importar audio existente), `retranscription.rs` (retranscribir una reunión), `device_monitor.rs` (desconexión/reconexión), `playback_monitor.rs` (aviso de Bluetooth), `permissions.rs`, `recording_preferences.rs`.

### Transcripción

- `whisper_engine/`: Whisper (`whisper-rs`) con aceleración por plataforma; modelos `ggml-*.bin` descargados de Hugging Face; `parallel_processor.rs` para reprocesado en paralelo.
- `parakeet_engine/`: Parakeet sobre ONNX Runtime (`ort`).
- Directorio de modelos: `<app_data_dir>/models` (Whisper) y subcarpeta para Parakeet (`parakeet_engine/commands.rs:542`, ruta exacta de la subcarpeta: ver código).

### Resúmenes (`summary/`)

- `service.rs::process_transcript_background`: lee configuración y clave del proveedor en SQLite, trocea la transcripción (`processor.rs`), llama al modelo y guarda en `summary_processes`.
- `llm_client.rs::LLMProvider`: `OpenAI`, `Claude`, `Groq`, `Ollama`, `OpenRouter`, `BuiltInAI`, `CustomOpenAI`. Los proveedores cloud sí salen a red; `Ollama` y `CustomOpenAI` usan el endpoint configurado; `BuiltInAI` no usa HTTP.
- `summary_engine/`: `ModelManager` (descarga y gestión de GGUF en `<app_data_dir>/models/summary`) y `SidecarManager` (arranca `llama-helper`, health check, keep-alive, cierre ordenado).
- `templates/`: plantillas JSON en `frontend/src-tauri/templates/` (inglés) y `templates/es/` (español); se empaquetan como `resources`.

### `llama-helper`

Protocolo JSON línea a línea por stdin/stdout (`llama-helper/src/main.rs`): peticiones `generate`, `ping`, `shutdown`; respuestas `response`, `pong`, `goodbye`, `error`. Usa `llama_cpp_2`. `SidecarManager` lo lanza como proceso hijo.

### Base de datos

SQLite con `sqlx`. Archivo `meeting_minutes.sqlite` en `app_data_dir`; migraciones en `frontend/src-tauri/migrations/` (10 archivos) ejecutadas por `sqlx::migrate!`. Si el archivo no existe y hay un `meeting_minutes.db` heredado, se copia. Si la primera apertura falla por corrupción, se borran `-wal`/`-shm` y se reintenta. En el primer arranque no se inicializa `AppState` hasta que el frontend invoque `import_and_initialize_database` o `initialize_fresh_database`. Detalle en [ERD](diagramas/base-de-datos-erd.html).

## Carpetas de datos

| Qué | Dónde | Evidencia |
| --- | --- | --- |
| Datos de la app (SQLite, modelos, logs) | `app_data_dir()` de Tauri (identificador `com.kike.meetfind`) | `database/manager.rs`, `tauri.conf.json` |
| Logs | `<app_data_dir>/logs` (release) o `logs-dev` (debug) | `lib.rs::startup_log_directory` |
| Modelos Whisper/Parakeet | `<app_data_dir>/models` | `whisper_engine/commands.rs:19` |
| Modelos de resumen (GGUF) | `<app_data_dir>/models/summary` | `summary_engine/commands.rs:53` |
| Grabaciones | carpeta `meet-find-recordings` bajo Música/Películas/Documentos según SO; configurable | `recording_preferences.rs:236-265` |
| Dentro de cada reunión | `audio.mp4`, `metadata.json`, `transcripts.json`, `.checkpoints/` | `recording_saver.rs`, `incremental_saver.rs` |
| Preferencias de UI | `preferences.json`, `recording_preferences.json`, `notifications.json` (plugin-store) | `grep` de los nombres |
| Datos de Meetily (origen del proyecto) | se copian una vez al nuevo directorio si este no existe; los originales no se tocan | `migration.rs` |

## Cómo se comunican las piezas

- **Frontend → Rust**: `invoke(<comando>)`. 168 comandos registrados; 2 invocados desde el frontend que no están registrados (ver [deuda técnica](deuda-tecnica.md)).
- **Rust → Frontend**: eventos (`app.emit`). 49 nombres distintos emitidos; la lista completa está en el [mapa de comandos y eventos](diagramas/comandos-y-eventos.html) y por pantalla en [screens/](screens/).
- **Frontend ↔ frontend**: `emit('model-config-updated')` entre componentes y `CustomEvent('start-recording-from-sidebar')` en `window`.
- **Rust ↔ `llama-helper`**: JSON por stdio.
- **Rust ↔ ffmpeg**: proceso hijo localizado por `audio/ffmpeg.rs::find_ffmpeg_path` (binario empaquetado junto al ejecutable, luego `PATH`, luego rutas locales).
- **Rust ↔ red**: solo según el proveedor elegido (cloud, Ollama, endpoint personalizado) y descargas de modelos (Hugging Face, Ollama). No hay analítica, telemetría, actualizaciones automáticas ni licencias (`AGENTS.md`).

## No verificado

- Backend de captura exacto en Windows y detalle de `capture/system.rs`.
- Subcarpeta exacta de modelos Parakeet.
- Cuál de los dos monitores de nivel (`level_monitor.rs` o `simple_level_monitor.rs`) se usa en cada plataforma; ambos emiten `audio-levels`.
