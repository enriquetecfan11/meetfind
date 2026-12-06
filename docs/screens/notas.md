# Pantalla: Notas (`/notes/[id]`) — datos de ejemplo

Diagrama de flujo: [pantalla-notas.html](../diagramas/pantalla-notas.html)

## Propósito

Mostrar una nota con título, fecha, asistentes, etiquetas y contenido. **Hoy solo muestra datos de ejemplo escritos en el código**, no datos del usuario.

## Archivos

`frontend/src/app/notes/[id]/page.tsx`. `generateStaticParams()` devuelve cuatro ids fijos (`team-sync-dec-26`, `product-review`, `project-ideas`, `action-items`) y `sampleData` define las notas (comentario en el código: "This would normally come from your database").

## Cómo se llega

`components/Sidebar/index.tsx:579` navega a `/notes/<id>` para los elementos cuyo id **no contiene un guion**; el resto va a `/meeting-details?id=<id>`. Con ids de reuniones reales (UUID con guiones) nunca se llega aquí. **No verificado** si algún elemento del menú genera ids sin guion.

## Comandos y eventos Tauri

Ninguno.

## Estado compartido

Ninguno.

## Precauciones

- Es una ruta de demostración; la tabla `meeting_notes` de SQLite (migración `20251223000000`) existe pero ninguna parte del código la usa (ver [deuda técnica](../deuda-tecnica.md)).
- Al ser exportación estática, un id fuera de `generateStaticParams` no tendría página.
- Si se implementan notas reales: usar la tabla `meeting_notes` (`notes_markdown`, `notes_json`), añadir comandos Tauri y actualizar este documento.
