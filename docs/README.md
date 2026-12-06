# Documentación de Meet Find

Documentación técnica derivada de la lectura del código (commit `8b6b748`). Lo que no se pudo comprobar se marca como **no verificado**. Los diagramas son HTML interactivo generado con [Archify](https://archify.si); sus fuentes JSON están en `diagramas/fuentes/`.

> Regla de mantenimiento (ver `AGENTS.md`): al terminar de tocar cualquier cosa, lo importante se documenta en su pantalla correspondiente.

## Índice

| Documento | Contenido |
| --- | --- |
| [architecture.md](architecture.md) | Frontend, núcleo Rust, `llama-helper`, ffmpeg, base de datos, carpetas de datos, modelos y cómo se comunican |
| [deuda-tecnica.md](deuda-tecnica.md) | Restos heredados, llamadas rotas y partes sin uso |

### Pantallas

| Pantalla | Ruta | Documento | Diagrama de flujo |
| --- | --- | --- | --- |
| Inicio / grabación | `/` | [screens/inicio-grabacion.md](screens/inicio-grabacion.md) | [pantalla-inicio](diagramas/pantalla-inicio.html) |
| Detalle de reunión | `/meeting-details?id=` | [screens/detalle-reunion.md](screens/detalle-reunion.md) | [pantalla-detalle-reunion](diagramas/pantalla-detalle-reunion.html) |
| Ajustes | `/settings` | [screens/ajustes.md](screens/ajustes.md) | [pantalla-ajustes](diagramas/pantalla-ajustes.html) |
| Onboarding | (sustituye a la app) | [screens/onboarding.md](screens/onboarding.md) | [pantalla-onboarding](diagramas/pantalla-onboarding.html) |
| Feedback | `/feedback` | [screens/feedback.md](screens/feedback.md) | [pantalla-feedback](diagramas/pantalla-feedback.html) |
| Notas (ejemplo) | `/notes/[id]` | [screens/notas.md](screens/notas.md) | [pantalla-notas](diagramas/pantalla-notas.html) |

### Diagramas generales (`diagramas/`)

Vista conjunta con todos los diagramas: [diagramas/index.md](diagramas/index.md).

| Diagrama | Tipo | Archivo |
| --- | --- | --- |
| Arquitectura general | architecture | [arquitectura-general.html](diagramas/arquitectura-general.html) |
| Grabación: secuencia | sequence | [grabacion-secuencia.html](diagramas/grabacion-secuencia.html) |
| Grabación: flujo de datos (captura → mezcla → VAD → transcripción → guardado → resumen) | dataflow | [grabacion-flujo-datos.html](diagramas/grabacion-flujo-datos.html) |
| Grabación: ciclo de vida del estado | lifecycle | [grabacion-ciclo-vida.html](diagramas/grabacion-ciclo-vida.html) |
| Base de datos (ERD) | erd | [base-de-datos-erd.html](diagramas/base-de-datos-erd.html) |
| Mapa de comandos y eventos Tauri | architecture | [comandos-y-eventos.html](diagramas/comandos-y-eventos.html) |

Los `.html` se abren en el navegador; no necesitan servidor.

## Cómo regenerar un diagrama

Edita el JSON de `diagramas/fuentes/<nombre>.json` y ejecuta, desde la raíz del repositorio, `node ~/.claude/skills/archify/bin/archify.mjs finalize <tipo> docs/diagramas/fuentes/<nombre>.json docs/diagramas/<nombre>.html --repo-root . --quality <perfil>`, donde `<perfil>` es el `meta.quality_profile` del JSON (`showcase`, salvo el ERD que usa `standard`). Las referencias de código de los diagramas apuntan al commit fijado en `meta.repository.revision` de cada JSON.
