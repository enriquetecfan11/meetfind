# Pantalla: Feedback (`/feedback`)

Diagrama de flujo: [pantalla-feedback.html](../diagramas/pantalla-feedback.html)

## Propósito

Mostrar una tarjeta con el enlace para abrir un issue en GitHub. No envía datos desde la aplicación.

## Archivos

`frontend/src/app/feedback/page.tsx` (`FeedbackPage`) y el enlace de la barra lateral (`components/Sidebar/index.tsx`, y `components/FeedbackLink.tsx` si se usa; **no verificado** dónde se monta).

## Comandos y eventos Tauri

- Comando: `open_external_url` (abre `https://github.com/enriquetecfan11/meet-find/issues/new/choose` en el navegador del sistema; implementado en `api/api.rs`).
- Eventos: ninguno.

## Estado compartido

Ninguno. Textos desde i18n (`feedback.*`).

## Precauciones

- No añadir envío de datos ni analítica: la app es autónoma y esas funciones se eliminaron a propósito (`AGENTS.md`).
- Si falla la apertura se muestra un toast de error (`feedback.openLinkError`).
- URL del repositorio inconsistente entre `Cargo.toml`, `tauri.conf.json` y esta pantalla (ver [deuda técnica](../deuda-tecnica.md)).
- Al abrir desde Ajustes, el botón "volver" usa `router.back()`; desde la barra lateral hay lógica para alternar `/feedback` y `/settings`.
