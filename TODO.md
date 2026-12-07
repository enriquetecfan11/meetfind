# TODO

Detalle y evidencia en [docs/deuda-tecnica.md](docs/deuda-tecnica.md). Prioridad entre corchetes: **alta**, **media** o **baja**.

## Esencial

- [x] **[alta]** Mejorar el inicio de la aplicación (a veces se veía el marco vacío en dev). Comprobado que ya arranca bien tras añadir el indicador de carga y `app/error.tsx` y corregir la sintaxis de `AISummary/Block.tsx`; la causa exacta no se llegó a confirmar. Si vuelve a pasar, guardar la consola de la webview y la salida de `./dev.sh`.
- [x] **[alta]** Corregir `api_get_auto_generate_setting` (registro comentado en `lib.rs`) y `builtin_ai_get_models_directory` (no registrado): el frontend los invoca y fallan.
- [x] **[media]** Revisar los eventos escuchados sin emisor en Rust: `transcription-complete`, `transcript-error`, `chunk-drop-warning`, `request-recording-toggle`.
- [x] **[media]** Probar a iniciar la grabación desde la bandeja.
- [x] **[baja]** Borrar o integrar el código que no se compila: `audio_v2/`, `audio/recording_saver_old.rs`, `audio/stt.rs`.
- [x] **[media]** Decidir qué hacer con `/notes/[id]` (datos de ejemplo) y con las tablas `licensing` y `meeting_notes`.

## Seguridad y privacidad

- [ ] **[alta]** Verificar si las claves API de `settings` y `transcript_settings` se guardan cifradas o en claro; si es en claro, valorar cifrarlas.
- [ ] **[media]** Revisar que ningún log exponga claves ni contenido de reuniones al revisar los comandos de resumen y de ajustes.

- [ ] **[media]** Quedan 10 avisos de `npm audit` que exigen cambiar de versión mayor: `next` (14 → 15.5 o 16; la app es estática, sus fallos son de servidor), `zod` (3 → 4), `i18next` (25 → 26), más `uuid` y `minimatch` indirectos. No usar `npm audit fix --force`.
- [ ] **[media]** Probar en la app el editor de resúmenes (escribir, pegar, guardar) tras subir `prosemirror-view` y `prosemirror-model`.

## Funcionalidad a medias

- [ ] **[baja]** Bandeja sin modelo de transcripción listo: por lectura, el menú se queda en "Iniciando" (sin probar).
- [ ] **[media]** Reproductor de audio: `AudioPlayer.tsx` y `useAudioPlayer.ts` existen pero no se usan; decidir si se integra en el detalle de reunión.
- [ ] **[media]** Eventos emitidos sin oyente (`recording-error`, `transcription-warning`, `transcript-chunk-loss-detected`, `import-warning`…): decidir si la UI debe avisar al usuario.
- [ ] **[baja]** Mostrar o eliminar `ConsoleToggle`, `BluetoothPlaybackWarning` y `LegacyDatabaseImport` (no los importa ninguna pantalla).
- [ ] **[baja]** Decidir qué hacer con los 41 comandos registrados sin uso en el frontend (procesamiento paralelo, notificaciones, audio del sistema).
- [ ] **[baja]** Unificar `level_monitor.rs` y `simple_level_monitor.rs` (ambos emiten `audio-levels`).

## Interfaz

- [ ] **[alta]** Rehacer el onboarding entero con otro enfoque (por definir). Flujo actual en [docs/screens/onboarding.md](docs/screens/onboarding.md).
- [x] **[media]** Mejorar la UI con la paleta de `assets/meetfind-colors.md`: tema claro/oscuro, Inter, logo, iconos y rediseño de barra lateral, inicio y grabación. Interfaz revisada en la app.

## Limpieza

- [ ] **[baja]** Revisar los archivos del frontend sin importadores (lista en la deuda técnica).
- [ ] **[baja]** Eliminar columnas heredadas de SQLite sin uso (`geminiApiKey`, `whisperModel`, claves de `transcript_settings`, `summary`/`action_items`/`key_points` en `transcripts`) tras confirmar que no se usan.
- [ ] **[baja]** Quitar de `package.json` el `main: electron/main.js` y el script `export`.
- [ ] **[baja]** Unificar la URL del repositorio (`meet-find` vs `meetfind`) en `Cargo.toml` y `tauri.conf.json`.
- [ ] **[baja]** Quitar comentarios y referencias del proyecto de origen en `audio/mod.rs` y `recording_manager.rs`.

## Releases

- [ ] **[alta]** Probar `scripts/build-mac.sh` (escrito, sin ejecutar).
- [x] **[alta]** Script de compilación en Windows (`scripts/build-windows.ps1`). Cerrado sin ejecutarlo: el instalador se genera desde Mac.
- [x] **[alta]** Compilación cruzada con `scripts/build-windows-from-mac.sh`: genera el instalador NSIS.
- [x] **[alta]** Probar el `.exe` en un Windows real: funciona.
- [x] **[alta]** Visual C++ Redistributable (`MSVCP140.dll`, `VCRUNTIME140.dll`). Cerrado porque la app funciona en Windows; el instalador no lo incluye, así que un equipo sin él necesitaría instalarlo aparte.
- [ ] **[alta]** Crear una release con instaladores para **Windows**, **macOS** y **Linux** (objetivos ya definidos en `tauri.conf.json`: `msi`, `nsis`, `app`, `dmg`, `deb`, `appimage`).
- [ ] **[alta]** Requisitos por plataforma: binarios `llama-helper-<triple>` y `ffmpeg-<triple>` en `frontend/src-tauri/binaries/` (no versionados), compilados para cada sistema.
- [ ] **[media]** Automatizarlo con un workflow de GitHub Actions que construya en los tres sistemas y adjunte los instaladores a la release.

## CI

- [ ] **[media]** Arreglar los 9 tests que fallan en `frontend/tests/` (detalle en la deuda técnica).
- [ ] **[media]** Workflow que pase `frontend/tests/` y compile el código Rust (hoy solo existe el de documentación).

## Documentación

- [ ] **[media]** Resolver los puntos "no verificado": backend de captura en Windows, subcarpeta de modelos Parakeet, dónde persiste `onboarding.rs` su estado, rutas que busca la importación de bases de datos heredadas.
- [ ] **[media]** Mantener los diagramas de `docs/diagramas/fuentes/` al día cuando cambie el flujo de una pantalla.
- [ ] **[baja]** Documentar el selector de idioma y las plantillas de resumen con más detalle (hoy solo en `README.md`).
- [ ] **[baja]** Actualizar Archify a la 3.3.5 (hay una versión más reciente que la 3.1.0 instalada).
