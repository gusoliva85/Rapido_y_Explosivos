#!/usr/bin/env bash
# Rápido y Explosiones: cierra lo anterior, levanta servidor y juego, y abre el navegador.
#   ./iniciar.sh [--produccion] [--sin-navegador]      (también anda con doble clic)
YO="$(readlink -f "$0")"
cd "$(dirname "$YO")" || exit 1

# Con doble clic no hay ventana donde mostrar nada: se vuelve a abrir dentro de una terminal.
if [ ! -t 1 ] && [ -z "$RYE_VENTANA" ] && [[ " $* " != *" --sin-navegador "* ]]; then
  export RYE_VENTANA=1
  if command -v konsole >/dev/null 2>&1; then exec konsole -e bash "$YO" "$@"
  elif command -v gnome-terminal >/dev/null 2>&1; then exec gnome-terminal --wait -- bash "$YO" "$@"
  elif command -v ptyxis >/dev/null 2>&1; then exec ptyxis --standalone -- bash "$YO" "$@"
  elif command -v xterm >/dev/null 2>&1; then exec xterm -e bash "$YO" "$@"
  fi
fi

esperar() { if [ -n "$RYE_VENTANA" ]; then echo; read -rp "Enter para cerrar esta ventana. " _; fi; }

# fnm, nvm y similares solo agregan Node a la terminal interactiva: acá se lo busca a mano.
if ! command -v node >/dev/null 2>&1; then
  FNM="${FNM_DIR:-$HOME/.local/share/fnm}"
  for n in "$FNM/aliases/default/bin" \
           $(ls -d "$FNM"/node-versions/*/installation/bin "${NVM_DIR:-$HOME/.nvm}"/versions/node/*/bin 2>/dev/null | sort -Vr) \
           "$HOME/.volta/bin" "$HOME/.asdf/shims" "$HOME/.local/share/mise/shims" "$HOME/.local/bin"; do
    if [ -x "$n/node" ]; then export PATH="$n:$PATH"; break; fi
  done
fi
if ! command -v node >/dev/null 2>&1; then
  echo "Falta Node.js. En Fedora: sudo dnf install nodejs"; esperar; exit 1
fi

node "$PWD/herramientas/arranque.mjs" "$@"
codigo=$?
[ "$codigo" -ne 0 ] && esperar
exit "$codigo"
