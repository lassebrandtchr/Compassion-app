#!/usr/bin/env bash
# Start appen lokalt (Mac, Linux eller en Claude Code-cloudsession).
# Brug:  ./start.sh          (port 8765)
#        ./start.sh 9000     (anden port)
# Stop:  Ctrl+C
set -euo pipefail

cd "$(dirname "$0")"
PORT="${1:-${PORT:-8765}}"

if ! command -v python3 >/dev/null 2>&1; then
  echo "Fejl: python3 mangler. På Mac: kør 'xcode-select --install' og prøv igen." >&2
  exit 1
fi

if command -v lsof >/dev/null 2>&1 && lsof -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Fejl: port $PORT er optaget. Prøv fx: ./start.sh 8766" >&2
  exit 1
fi

URL="http://localhost:$PORT"
echo "Appen kører på $URL"

# Adresse til test på telefon/tablet på samme wifi (kun Mac).
if command -v ipconfig >/dev/null 2>&1; then
  LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || true)"
  [ -n "$LAN_IP" ] && echo "På telefonen (samme wifi): http://$LAN_IP:$PORT"
fi
echo "Stop med Ctrl+C."

# Åbn browseren på Mac, når serveren er oppe.
if command -v open >/dev/null 2>&1 && [ -z "${NO_OPEN:-}" ]; then
  (sleep 1; open "$URL") &
fi

exec python3 -m http.server "$PORT" --bind 0.0.0.0
