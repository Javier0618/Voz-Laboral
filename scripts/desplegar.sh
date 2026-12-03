#!/usr/bin/env bash
# Actualiza la web en el VPS: descarga los cambios de GitHub, compila y
# publica sin dejar la web rota mientras compila.
#
# Uso, desde la carpeta del proyecto (/www/wwwroot/tuvozlaboral.com):
#   bash scripts/desplegar.sh
#
# Compila en .dist-nuevo y, solo si todo sale bien, la cambia por dist/.
# Si algo falla, la web sigue con la versión anterior.
set -euo pipefail

cd "$(dirname "$0")/.."
RAMA="${RAMA:-main}"

echo "→ Descargando cambios de GitHub ($RAMA)…"
git fetch origin "$RAMA"
git reset --hard "origin/$RAMA"
DESPUES="$(git rev-parse HEAD)"

# HEAD puede haber avanzado aunque fallara la compilación anterior.
# El marcador pertenece al dist activo y solo existe cuando terminó el build.
PUBLICADO="$(cat dist/.revision-publicada 2>/dev/null || true)"
if [[ ! "$PUBLICADO" =~ ^[0-9a-f]{40}$ ]]; then PUBLICADO=""; fi
if [ "$PUBLICADO" = "$DESPUES" ] && [ -s dist/index.html ] && [ "${FORZAR:-0}" != "1" ]; then
  echo "✓ Este commit ya está publicado. (Para compilar igualmente: FORZAR=1 bash scripts/desplegar.sh)"
  exit 0
fi
git --no-pager log --oneline -1

# Instala dependencias solo si cambiaron (o si no existen).
if [ -z "$PUBLICADO" ] || [ ! -x node_modules/.bin/vite ] || ! git diff --quiet "$PUBLICADO" "$DESPUES" -- package.json package-lock.json; then
  echo "→ Instalando dependencias…"
  npm ci --no-audit --no-fund
fi

echo "→ Compilando…"
rm -rf .dist-nuevo
npx tsc --noEmit
npx vite build --outDir .dist-nuevo --emptyOutDir
SITEMAP_OUT=.dist-nuevo node scripts/generar-sitemap.mjs
# Autoriza el ID público de AdSense; nunca generar un ads.txt con HTML.
ADS_TXT_OUT=.dist-nuevo/ads.txt node scripts/generar-ads-txt.mjs

printf "%s\n" "$DESPUES" > .dist-nuevo/.revision-publicada

echo "→ Publicando…"
rm -rf .dist-anterior
[ -d dist ] && mv dist .dist-anterior
mv .dist-nuevo dist
rm -rf .dist-anterior

echo "✓ Listo: $(git --no-pager log --oneline -1)"
