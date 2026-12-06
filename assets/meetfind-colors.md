# MeetFind — Paleta de colores

Identidad visual premium y minimalista, inspirada en macOS.

## Colores oficiales

| Color | HEX | RGB | Uso |
|---|---|---|---|
| Midnight | `#111827` | 17, 24, 39 | Fondo oscuro y texto en modo claro |
| Mint | `#52E4BC` | 82, 228, 188 | Marca, logo y acentos principales |
| Blue | `#80A7FF` | 128, 167, 255 | Acentos secundarios e inteligencia artificial |
| Snow | `#F8FAFC` | 248, 250, 252 | Fondo claro y texto en modo oscuro |

## Variables CSS

```css
:root {
  --brand-midnight: #111827;
  --brand-mint: #52E4BC;
  --brand-blue: #80A7FF;
  --brand-snow: #F8FAFC;
  --brand-gradient: linear-gradient(135deg, #52E4BC, #80A7FF);
}
```

## Recomendaciones de uso

- Modo oscuro: Midnight como fondo y Snow como texto.
- Modo claro: Snow como fondo y Midnight como texto.
- Utilizar Mint como acento principal y Blue como secundario.
- Para botones con fondo Mint o Blue, utilizar texto Midnight.
- Evitar texto Mint o Blue sobre Snow por su bajo contraste.
- Reservar el degradado para el logotipo, icono y elementos destacados.

El degradado es una propuesta de implementación basada en los colores de marca.
