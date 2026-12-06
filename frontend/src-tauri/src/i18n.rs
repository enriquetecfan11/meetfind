//! Minimal Rust-side translations for text the OS shows (tray menu, notifications,
//! native dialog filters). The webview owns everything else through react-i18next.
//!
//! The language lives in a static so notification builders and the tray can read it
//! without threading a parameter through every call site. It is set at startup from
//! `preferences.json` (key `ui_language`) and by the `set_ui_language` command.

use std::sync::RwLock;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Lang {
    Es,
    En,
}

impl Lang {
    pub fn from_code(code: &str) -> Option<Lang> {
        match code.trim().to_ascii_lowercase().split(['-', '_']).next()? {
            "es" => Some(Lang::Es),
            "en" => Some(Lang::En),
            _ => None,
        }
    }

    pub fn code(self) -> &'static str {
        match self {
            Lang::Es => "es",
            Lang::En => "en",
        }
    }
}

/// Spanish is the app default; English is the fallback for unknown keys.
static CURRENT: RwLock<Lang> = RwLock::new(Lang::Es);

pub fn current() -> Lang {
    CURRENT.read().map(|l| *l).unwrap_or(Lang::Es)
}

pub fn set_current(lang: Lang) {
    if let Ok(mut guard) = CURRENT.write() {
        *guard = lang;
    }
}

fn es(key: &str) -> Option<&'static str> {
    Some(match key {
        "tray.tooltip" => "Meet Find",
        "tray.downloading_model" => "⏳ Descargando modelo de transcripción...",
        "tray.start_recording" => "Iniciar grabación",
        "tray.starting" => "🔄 Iniciando grabación...",
        "tray.pause_recording" => "⏸ Pausar grabación",
        "tray.stop_recording" => "⏹ Detener grabación",
        "tray.pausing" => "⏸ Pausando...",
        "tray.resume_recording" => "▶ Reanudar grabación",
        "tray.resuming" => "▶ Reanudando...",
        "tray.stopping" => "⏹ Deteniendo...",
        "tray.open_window" => "Abrir ventana principal",
        "tray.settings" => "Ajustes",
        "tray.check_updates" => "Buscar actualizaciones",
        "tray.quit" => "Salir",
        "notif.title" => "Meet Find",
        "notif.title_error" => "Error de Meet Find",
        "notif.recording_started_named" => "Grabación iniciada para la reunión: {name}",
        "notif.recording_started" => "La grabación ha comenzado. Avisa a los demás participantes de que estás grabando.",
        "notif.recording_stopped" => "La grabación se ha detenido y guardado",
        "notif.recording_stopped_short" => "La grabación se ha detenido",
        "notif.recording_paused" => "La grabación se ha pausado",
        "notif.recording_resumed" => "La grabación se ha reanudado",
        "notif.transcription_saved" => "Transcripción completada y guardada en: {path}",
        "notif.transcription_done" => "La transcripción ha finalizado",
        "notif.reminder_named" => "La reunión «{title}» empieza en {minutes} minutos",
        "notif.reminder" => "La reunión empieza en {minutes} minutos",
        "notif.test" => "Esta es una notificación de prueba para comprobar que el sistema funciona correctamente",
        "dialog.database_files" => "Archivos de base de datos",
        "dialog.audio_files" => "Archivos de audio",
        _ => return None,
    })
}

fn en(key: &str) -> Option<&'static str> {
    Some(match key {
        "tray.tooltip" => "Meet Find",
        "tray.downloading_model" => "⏳ Downloading transcription model...",
        "tray.start_recording" => "Start Recording",
        "tray.starting" => "🔄 Starting Recording...",
        "tray.pause_recording" => "⏸ Pause Recording",
        "tray.stop_recording" => "⏹ Stop Recording",
        "tray.pausing" => "⏸ Pausing...",
        "tray.resume_recording" => "▶ Resume Recording",
        "tray.resuming" => "▶ Resuming...",
        "tray.stopping" => "⏹ Stopping...",
        "tray.open_window" => "Open Main Window",
        "tray.settings" => "Settings",
        "tray.check_updates" => "Check for Updates",
        "tray.quit" => "Quit",
        "notif.title" => "Meet Find",
        "notif.title_error" => "Meet Find Error",
        "notif.recording_started_named" => "Recording started for meeting: {name}",
        "notif.recording_started" => "Recording has started. Please inform others in the meeting that you are recording.",
        "notif.recording_stopped" => "Recording has been stopped and saved",
        "notif.recording_stopped_short" => "Recording has stopped",
        "notif.recording_paused" => "Recording has been paused",
        "notif.recording_resumed" => "Recording has been resumed",
        "notif.transcription_saved" => "Transcription completed and saved to: {path}",
        "notif.transcription_done" => "Transcription has been completed",
        "notif.reminder_named" => "Meeting '{title}' starts in {minutes} minutes",
        "notif.reminder" => "Meeting starts in {minutes} minutes",
        "notif.test" => "This is a test notification to verify the system is working correctly",
        "dialog.database_files" => "Database Files",
        "dialog.audio_files" => "Audio Files",
        _ => return None,
    })
}

/// Payload for events that carry a user-visible notice or error.
///
/// `message` stays the English text so older listeners keep working; new listeners translate
/// `code` (with `params`) through react-i18next and fall back to `message` for unknown codes.
pub fn coded_notice(
    error: bool,
    code: &str,
    message: impl Into<String>,
    params: serde_json::Value,
) -> serde_json::Value {
    serde_json::json!({
        "error": error,
        "message": message.into(),
        "code": code,
        "params": params,
    })
}

/// Looks up `key` in the current language, then English, then returns the key itself.
pub fn tr(key: &'static str) -> &'static str {
    let primary = match current() {
        Lang::Es => es(key),
        Lang::En => en(key),
    };
    primary.or_else(|| en(key)).unwrap_or(key)
}

/// Like [`tr`], replacing `{name}` placeholders with the given values.
pub fn tr_fmt(key: &'static str, args: &[(&str, &str)]) -> String {
    let mut text = tr(key).to_string();
    for (name, value) in args {
        text = text.replace(&format!("{{{}}}", name), value);
    }
    text
}

#[cfg(test)]
mod tests {
    use super::*;

    const KEYS: &[&str] = &[
        "tray.tooltip", "tray.downloading_model", "tray.start_recording", "tray.starting",
        "tray.pause_recording", "tray.stop_recording", "tray.pausing", "tray.resume_recording",
        "tray.resuming", "tray.stopping", "tray.open_window", "tray.settings",
        "tray.check_updates", "tray.quit", "notif.title", "notif.title_error",
        "notif.recording_started_named", "notif.recording_started", "notif.recording_stopped",
        "notif.recording_stopped_short", "notif.recording_paused", "notif.recording_resumed",
        "notif.transcription_saved", "notif.transcription_done", "notif.reminder_named",
        "notif.reminder", "notif.test", "dialog.database_files", "dialog.audio_files",
    ];

    #[test]
    fn every_key_exists_in_both_languages() {
        for key in KEYS {
            assert!(es(key).is_some(), "missing es key {key}");
            assert!(en(key).is_some(), "missing en key {key}");
        }
    }

    #[test]
    fn parses_language_codes() {
        assert_eq!(Lang::from_code("es-ES"), Some(Lang::Es));
        assert_eq!(Lang::from_code("EN"), Some(Lang::En));
        assert_eq!(Lang::from_code("fr"), None);
    }
}
