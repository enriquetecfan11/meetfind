# Pantalla: Onboarding (primer arranque)

Diagrama de flujo: [pantalla-onboarding.html](../diagramas/pantalla-onboarding.html)

## Propósito

Preparar la aplicación la primera vez: bienvenida, inicializar la base de datos (nueva o importando una anterior), descargar el modelo de transcripción (Parakeet) y el de resumen recomendado, y pedir permisos de micrófono y audio del sistema (solo macOS).

## Archivos

- `frontend/src/components/onboarding/` (`OnboardingFlow.tsx`, `OnboardingContainer.tsx`, `steps/{WelcomeStep, SetupOverviewStep, DownloadProgressStep, PermissionsStep}.tsx`, `shared/`).
- `frontend/src/contexts/OnboardingContext.tsx` (estado y orquestación).
- `frontend/src/components/DatabaseImport/` (`HomebrewDatabaseDetector.tsx`; `LegacyDatabaseImport.tsx` no se importa).
- Decisión de mostrarlo: `frontend/src/app/layout.tsx`.
- Rust: `onboarding.rs`, `database/{commands, setup, manager}.rs`, `parakeet_engine/`, `summary/summary_engine/`, `audio/permissions.rs`.

## Pasos (cuatro)

1. `WelcomeStep`. 2. `SetupOverviewStep`: inicializa la base de datos y muestra las descargas recomendadas. 3. `DownloadProgressStep`: descarga Parakeet y el modelo de resumen según plataforma y RAM. 4. `PermissionsStep`: solo si `platform() === 'macos'`.

## Comandos Tauri que usa

`get_onboarding_status`, `save_onboarding_status_cmd`, `complete_onboarding`, `check_first_launch`, `check_default_legacy_database`, `check_homebrew_database`, `detect_legacy_database`, `select_legacy_database_path`, `import_and_initialize_database`, `initialize_fresh_database`, `parakeet_init`, `parakeet_get_available_models`, `parakeet_has_available_models`, `parakeet_download_model`, `parakeet_retry_download`, `builtin_ai_get_recommended_model`, `builtin_ai_is_model_ready`, `builtin_ai_download_model`, `trigger_microphone_permission`, `trigger_system_audio_permission_command`, `open_system_settings`.

## Eventos Tauri

Escucha `parakeet-model-download-progress|complete|error`, `builtin-ai-download-progress`. Rust emite `first-launch-detected` (desde `database/setup.rs`) y `database-initialized` (tras importar o crear la base), pero **el frontend no los escucha**; usa el comando `check_first_launch`.

## Estado compartido

`OnboardingContext` (paso actual, progreso, modelos). `layout.tsx` guarda `showOnboarding` y recarga la ventana (`window.location.reload()`) al terminar. `AppState` (base de datos) no se registra en Rust hasta que se inicializa la base.

## Precauciones

- Si no se puede leer el estado, la app muestra el onboarding por defecto.
- Para repetirlo en desarrollo (macOS y Linux): `./dev.sh --reset`. Renombra `onboarding-status.json` a `.bak`; no borra reuniones ni modelos. Al completarlo de nuevo se sobrescribe la configuración de modelos de resumen y transcripción.
- Hasta terminar el onboarding no se gestionan arrastres de archivos de audio. La bandeja solo ofrece grabar durante el onboarding si el modelo Parakeet ya está disponible (`tray.rs`, `check_can_record`).
- En el primer arranque no hay `AppState`; cualquier comando que acceda a la base fallaría hasta inicializarla.
- Las descargas son pesadas y pueden reintentarse; no bloquear la interfaz.
- Flujo de permisos solo en macOS: respetar el manejo de permisos de plataforma (`AGENTS.md`).
- `SetupOverviewStep` y el selector de importación de base de datos dependen de rutas heredadas (Homebrew/Meetily); detalle de las rutas buscadas: **no verificado**.
