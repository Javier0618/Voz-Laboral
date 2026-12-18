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

# Un despliegue manual y el cron no deben tocar la misma carpeta temporal.
exec 9>.despliegue.lock
if ! flock -n 9; then
  echo "→ Ya hay un despliegue en curso. Se comprobará en la próxima ejecución."
  exit 0
fi
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "✗ Hay cambios locales en archivos del repositorio; no se despliega." >&2
  exit 1
fi

# La tarea editorial usa exclusivamente el código ya validado en este VPS.
if [ "${SOLO_EDITORIAL:-0}" = 1 ]; then
  if [ "$(git rev-parse HEAD)" != "$(cat dist/.revision-publicada 2>/dev/null)" ]; then
    echo "El código local no coincide con el publicado. Se requiere un despliegue manual." >&2
    exit 1
  fi
else
  echo "→ Descargando cambios de GitHub ($RAMA)…"
  git fetch origin "$RAMA"
  git merge --ff-only "origin/$RAMA"
  if [ "$(git rev-parse HEAD)" != "$(git rev-parse "origin/$RAMA")" ]; then
    echo "✗ HEAD tiene cambios que no coinciden con el remoto; no se despliega." >&2
    exit 1
  fi
fi
DESPUES="$(git rev-parse HEAD)"

# HEAD puede haber avanzado aunque fallara la compilación anterior.
# El marcador pertenece al dist activo y solo existe cuando terminó el build.
PUBLICADO="$(cat dist/.revision-publicada 2>/dev/null || true)"
if [[ ! "$PUBLICADO" =~ ^[0-9a-f]{40}$ ]]; then PUBLICADO=""; fi
if [ "$PUBLICADO" = "$DESPUES" ] && [ -s dist/index.html ] && [ "${FORZAR:-0}" != "1" ]; then
  EDITORIAL_ACTIVA="$(cat dist/.revision-editorial 2>/dev/null || true)"
  EDITORIAL_ACTUAL="$(node scripts/generar-sitemap.mjs --revision-editorial)"
  if [ "$EDITORIAL_ACTIVA" = "$EDITORIAL_ACTUAL" ] && [ -s dist/sitemap.xml ] && [ -s dist/spa.html ] && [ -s dist/spa-privada.html ]; then
    echo "✓ El código y el catálogo editorial ya están publicados."
    exit 0
  fi
  echo "→ Cambió el catálogo editorial; actualizando HTML y sitemap…"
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
SITEMAP_REQUIRE_DATA=1 SITEMAP_OUT=.dist-nuevo node scripts/generar-sitemap.mjs
# Autoriza el ID público de AdSense; nunca generar un ads.txt con HTML.
ADS_TXT_OUT=.dist-nuevo/ads.txt node scripts/generar-ads-txt.mjs

for archivo in index.html spa.html spa-privada.html sitemap.xml robots.txt .revision-editorial; do
  if [ ! -s ".dist-nuevo/$archivo" ]; then
    echo "✗ El build no generó $archivo; se conserva la versión publicada." >&2
    exit 1
  fi
done
printf "%s\n" "$DESPUES" > .dist-nuevo/.revision-publicada

echo "→ Publicando…"
rm -rf .dist-anterior
[ -d dist ] && mv dist .dist-anterior
if ! mv .dist-nuevo dist; then
  [ ! -d dist ] && [ -d .dist-anterior ] && mv .dist-anterior dist
  exit 1
fi
rm -rf .dist-anterior

echo "✓ Listo: $(git --no-pager log --oneline -1)"
