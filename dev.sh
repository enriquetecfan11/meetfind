#!/bin/sh
# Arranca Meet Find en modo desarrollo.
# Uso: ./dev.sh          arranque normal
#      ./dev.sh --reset  repite el onboarding (no borra reuniones ni modelos)
set -e

if [ "${1:-}" = "--reset" ]; then
    if [ "$(uname)" = "Darwin" ]; then
        DATOS="$HOME/Library/Application Support/com.kike.meetfind"
    else
        DATOS="${XDG_DATA_HOME:-$HOME/.local/share}/com.kike.meetfind"
    fi
    if [ -f "$DATOS/onboarding-status.json" ]; then
        mv "$DATOS/onboarding-status.json" "$DATOS/onboarding-status.json.bak"
        echo "Onboarding reseteado (copia en onboarding-status.json.bak)"
    fi
fi

# Añade cargo al PATH aunque la shell no lo haya cargado.
if [ -f "$HOME/.cargo/env" ]; then
    . "$HOME/.cargo/env"
fi

if ! command -v cargo >/dev/null 2>&1; then
    echo "No se encuentra cargo. Instala Rust desde https://rustup.rs" >&2
    exit 1
fi

# Deja cargo disponible en las terminales nuevas de zsh (solo se añade una vez).
LINEA='. "$HOME/.cargo/env"'
ZSHRC="${ZDOTDIR:-$HOME}/.zshrc"
if [ -f "$HOME/.cargo/env" ] && [ "$(basename "${SHELL:-}")" = "zsh" ] &&
    ! grep -qxF "$LINEA" "$ZSHRC" 2>/dev/null; then
    printf '\n%s\n' "$LINEA" >>"$ZSHRC"
    echo "Añadido cargo a $ZSHRC"
fi

cd "$(dirname "$0")/frontend"
exec npm run tauri dev
