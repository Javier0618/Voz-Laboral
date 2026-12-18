# Despliegue en el VPS (Nginx)

La web es un sitio estático. Las guías publicadas tienen HTML propio y las vistas dinámicas válidas usan una plantilla SPA separada. Nginx debe devolver 404 para las rutas que no corresponden a un archivo o a una vista dinámica admitida.

## Clonar y actualizar desde GitHub

Carpeta del proyecto en el VPS: `/www/wwwroot/tuvozlaboral.com`. Nginx sirve `dist/`, así que el código fuente, `.git` y `.env` no son accesibles desde la web.

### Una sola vez

1. Necesitas Node.js 20 o superior y Git (`node -v`, `git --version`). Puedes instalar Node desde aaPanel → App Store → «Node.js version manager».
2. Si el repositorio es privado, crea una clave de solo lectura para el VPS:
   ```bash
   ssh-keygen -t ed25519 -C "vps-tuvozlaboral" -f ~/.ssh/tuvozlaboral -N ""
   ```
   Copia la clave pública (`cat ~/.ssh/tuvozlaboral.pub`) en GitHub → repositorio → Settings → Deploy keys → Add deploy key, sin marcar «Allow write access». Después añade esto a `~/.ssh/config`:
   ```
   Host github-tuvozlaboral
       HostName github.com
       User git
       IdentityFile ~/.ssh/tuvozlaboral
       IdentitiesOnly yes
   ```
3. Convierte la carpeta en una copia del repositorio. Así se conservan los archivos que no son del repositorio, como `.env` y el `.user.ini` de aaPanel:
   ```bash
   cd /www/wwwroot/tuvozlaboral.com
   git init -b main
   git remote add origin git@github-tuvozlaboral:Javier0618/Voz-Laboral.git
   git fetch origin main
   git checkout -f -B main origin/main
   ```
   Si el repositorio es público, usa `https://github.com/Javier0618/Voz-Laboral.git` como dirección y sáltate el paso 2.
4. Crea o revisa el archivo `.env`. Las variables están en la sección «Variables al compilar».
5. Compila y publica por primera vez:
   ```bash
   FORZAR=1 bash scripts/desplegar.sh
   ```

### Cada vez que haya cambios

```bash
cd /www/wwwroot/tuvozlaboral.com && bash scripts/desplegar.sh
```

El script hace esto:
- Descarga `main` y solo avanza si puede hacerlo sin sobrescribir cambios locales. Si hay cambios en archivos seguidos por Git o commits locales divergentes, se detiene.
- Reinstala las dependencias solo si cambiaron.
- Compila en una carpeta aparte (`.dist-nuevo`) y solo al final la cambia por `dist/`. Si algo falla, la web sigue con la versión anterior.
- Si no han cambiado el código ni las publicaciones (alta, edición o retiro), no recompila. Un fallo al consultar el catálogo no reemplaza el sitio activo ni su sitemap. Usa la clave pública de Supabase ya configurada; no necesitas crear un secreto adicional. Para compilar igualmente, por ejemplo tras cambiar `.env`, usa `FORZAR=1 bash scripts/desplegar.sh`.

### Opcional: actualizar solo

En aaPanel → Cron → Add task → tipo «Shell script», cada 10 minutos:

```bash
cd /www/wwwroot/tuvozlaboral.com && bash scripts/desplegar.sh >> /www/wwwlogs/tuvozlaboral-despliegue.log 2>&1
```

Si el cron está activo, una publicación nueva entra al HTML inicial y al sitemap en la siguiente ejecución exitosa, aunque no haya un commit nuevo. Si no ocurre, comprueba el último registro de la tarea y que tenga acceso a `node`, `npm` y `git` con el mismo entorno del despliegue manual. No publiques el archivo `.env` ni credenciales al compartir el registro. Verifica que la ruta aparezca en `/sitemap.xml` y que su HTML inicial tenga el título y el canonical de la nota. No cierres las rutas nuevas con un 404 mientras puedan estar pendientes de esa regeneración.

## Con aaPanel (configuración actual del VPS)

El VPS usa **aaPanel**, que gestiona Nginx y los certificados por su cuenta:

- **Nginx de aaPanel:** está en `/www/server/nginx/`. Para comprobar y recargar usa ese binario, no el comando `nginx` del sistema, que apunta a otra instalación:
  ```bash
  /www/server/nginx/sbin/nginx -t && /www/server/nginx/sbin/nginx -s reload
  ```
- **Configuración del sitio:** Website → `tuvozlaboral.com` → Conf → Config file. Conserva los certificados y la caché de recursos. Después de desplegar el nuevo build y confirmar que Cron lo actualiza, guarda una copia de la configuración actual y sustituye el antiguo `location /` por los bloques del archivo [tuvozlaboral-rutas.conf](nginx/tuvozlaboral-rutas.conf) dentro del servidor HTTPS. Valida con el binario de aaPanel antes de recargar. Si fallan pruebas públicas tras la recarga, restaura la copia de la configuración, valida y recarga de nuevo.
  No uses un fallback general a `/index.html`. Una guía inexistente debe devolver 404, y las páginas protegidas, la búsqueda y las rutas de datos válidas conservan su navegación React sin usar los metadatos de Inicio.
  La sección **URL rewrite** del panel debe quedar vacía si el `location /` ya está en el archivo; si no, Nginx da un error por bloque duplicado.
- **Certificados:** se emiten desde el panel (SSL → Let's Encrypt), no con Certbot. Al cambiar el SSL o los dominios, aaPanel regenera el archivo de configuración: revisa que conserve los cambios.
- **Cabeceras propias:** lo que pongas en `/www/server/panel/vhost/nginx/extension/tuvozlaboral.com/*.conf` el panel no lo toca.

### Comprobación pública tras el despliegue

Sin iniciar sesión, verifica que cada URL publicada sirva su encabezado, canónica y entrada del sitemap. Usa dos o más rutas conocidas y pasa `--verificar-404` solo después de activar la configuración Nginx nueva. También puedes proteger un dato editorial esperado con `--contiene '/derechos/slug/=texto'`.

```bash
node scripts/verificar-publicacion.mjs --verificar-404 \
  /derechos/salario-minimo-2027/ \
  /derechos/el-comercio-minorista-vendio-mas-en-octubre-pero-cayo-el-empleo-temporal/
```

Prueba además en el navegador las calculadoras, el ingreso, la recuperación de contraseña y la moderación al entrar por enlace directo y recargar. Comprueba que las guías públicas conservan sus rutas y que una nueva publicación aparece en el HTML inicial y el sitemap tras el siguiente Cron, sin volver a desplegar a mano. Esta prueba no solicita la indexación ni garantiza la aprobación de AdSense.

## Configuración recomendada (Nginx sin panel)

Reemplaza `/var/www/tuvozlaboral/dist` por la ruta real de tu carpeta `dist`.

```nginx
# http → https, y www → sin www
server {
    listen 80;
    listen [::]:80;
    server_name tuvozlaboral.com www.tuvozlaboral.com;
    return 301 https://tuvozlaboral.com$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name www.tuvozlaboral.com;
    ssl_certificate     /etc/letsencrypt/live/tuvozlaboral.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tuvozlaboral.com/privkey.pem;
    return 301 https://tuvozlaboral.com$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name tuvozlaboral.com;

    ssl_certificate     /etc/letsencrypt/live/tuvozlaboral.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tuvozlaboral.com/privkey.pem;

    root /var/www/tuvozlaboral/dist;
    index index.html;

    # Cabeceras de seguridad (docs/checklist-seguridad.md)
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=()" always;
    add_header X-Frame-Options "DENY" always;

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml text/xml text/plain;

    # Archivos con huella en el nombre: caché de un año.
    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
        add_header X-Content-Type-Options "nosniff" always;
        try_files $uri =404;
    }

    # La página principal no se guarda en caché: así cada despliegue se ve al instante.
    location = /index.html {
        add_header Cache-Control "no-cache";
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
        add_header X-Frame-Options "DENY" always;
    }

    # Copia aquí los bloques de docs/nginx/tuvozlaboral-rutas.conf.
}
```

Ojo: en Nginx, un `add_header` dentro de un `location` anula los del `server`. Por eso se repiten en `/assets/` y en `/index.html`.

## Certificado con www

El certificado actual no incluye `www.tuvozlaboral.com`, así que quien escriba la dirección con `www` ve un aviso de «sitio no seguro». Amplíalo con Certbot:

```bash
sudo certbot --nginx -d tuvozlaboral.com -d www.tuvozlaboral.com
```

Después comprueba la configuración y recarga Nginx:

```bash
sudo nginx -t
```

```bash
sudo systemctl reload nginx
```

## Comprobación

Estas direcciones deben responder 200:

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://tuvozlaboral.com/derechos
```

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://tuvozlaboral.com/politicas/cookies
```

Y esta debe redirigir (301) a `https://tuvozlaboral.com/`:

```bash
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" https://www.tuvozlaboral.com/
```

Comprueba además que un slug de guía inexistente y una ruta arbitraria devuelvan **404**, que una guía real devuelva **200** con su propio título y canonical, que `/buscar?q=prima` y `/cuenta` conserven sus formularios, y que `/calculadoras/liquidacion` redirija a `/liquidacion/`. Para perfiles de empresas y experiencias, Nginx solo valida el patrón: un identificador con formato admitido pero inexistente lo resuelve React; para un 404 HTTP también allí hace falta validarlo en servidor.

Si GitHub muestra PR #37 fusionado pero el artículo no aparece en el sitemap, verifica en aaPanel que el cron de despliegue esté activo y revisa `/www/wwwlogs/tuvozlaboral-despliegue.log`. Compara `git rev-parse HEAD` con `cat dist/.revision-publicada` y `node scripts/generar-sitemap.mjs --revision-editorial` con `cat dist/.revision-editorial`. Las huellas de `dist` solo se actualizan al promover un build válido.

## Variables al compilar

Ponlas en el archivo `.env` de la carpeta del proyecto, antes de ejecutar `npm run build`:

```
VITE_SUPABASE_URL=…
VITE_SUPABASE_ANON_KEY=…
VITE_CONTACT_EMAIL=…
VITE_GA_ID=G-…
VITE_TURNSTILE_SITE_KEY=0x4…
VITE_GOOGLE_CLIENT_ID=….apps.googleusercontent.com
```

El ID de Google Analytics (`VITE_GA_ID`) ya está en `.env.production`, que va en el repositorio y se usa en cada compilación: no hace falta ponerlo en el `.env` del VPS ni pegar la etiqueta de Google en `index.html`. Sin `VITE_GA_ID` no se carga Google Analytics ni aparece el aviso de cookies. Sin `VITE_TURNSTILE_SITE_KEY` no aparece la verificación anti-robots.

## Protección contra bots (Cloudflare Turnstile)

Turnstile es la casilla «No soy un robot» de Cloudflare: gratis, sin imágenes que adivinar y casi siempre invisible. Protege el registro, el inicio de sesión, la recuperación de contraseña y el envío de experiencias sin cuenta. No hace falta que el dominio esté en Cloudflare.

**El orden importa.** Si activas la protección en Supabase antes de que la web envíe el token, nadie podrá iniciar sesión.

1. **Crear las claves.** En [dash.cloudflare.com](https://dash.cloudflare.com) (cuenta gratis) → **Turnstile** → **Add widget**:
   - Nombre: `TuVozLaboral`.
   - Hostnames: `tuvozlaboral.com` y `www.tuvozlaboral.com`.
   - Widget mode: **Managed**.

   Al crearlo, Cloudflare te da una **Site Key** (pública) y una **Secret Key** (secreta).
2. **Web.** En el `.env` del VPS añade `VITE_TURNSTILE_SITE_KEY=` seguido de la **Site Key**, y publica con `FORZAR=1 bash scripts/desplegar.sh`. Abre `/cuenta`: debe aparecer la verificación encima del botón. Supabase ignora el token mientras no actives el paso 3, así que todo sigue funcionando.
3. **Registro e inicio de sesión.** En Supabase → **Authentication → Attack Protection** → activa **Enable Captcha protection**, elige **Cloudflare Turnstile**, pega la **Secret Key** y guarda.
4. **Envíos sin cuenta.** En Supabase → **SQL Editor**, ejecuta la migración `20261102002100_turnstile.sql` y después esto, con tu **Secret Key**:
   ```sql
   insert into private.app_settings (name, value) values ('turnstile_secret', 'TU-SECRET-KEY')
   on conflict (name) do update set value = excluded.value, updated_at = now();
   ```
5. **Probar.** Cierra sesión y vuelve a entrar. Luego envía una experiencia sin cuenta de prueba y recházala desde Moderación.

**Desactivarla**, en orden inverso:

1. Ejecuta `delete from private.app_settings where name = 'turnstile_secret';`.
2. Desactiva el captcha en **Attack Protection**.
3. Quita la línea del `.env` y vuelve a publicar.

Si Cloudflare no responde, los envíos sin cuenta se rechazan con el mensaje «No pudimos comprobar que no eres un robot» en lugar de aceptarse sin comprobar.

## Política de seguridad de contenidos (opcional, más adelante)

Una cabecera `Content-Security-Policy` limita desde dónde puede cargar scripts la página. Pruébala primero en modo solo informe, para no romper Google Analytics ni Supabase. Reemplaza `TU-PROYECTO` por el de tu URL de Supabase:

```nginx
add_header Content-Security-Policy-Report-Only "default-src 'self'; script-src 'self' https://www.googletagmanager.com https://challenges.cloudflare.com https://accounts.google.com; frame-src https://challenges.cloudflare.com https://accounts.google.com; connect-src 'self' https://accounts.google.com https://TU-PROYECTO.supabase.co https://www.google-analytics.com https://*.analytics.google.com https://*.google-analytics.com; img-src 'self' data: https://TU-PROYECTO.supabase.co https://www.google-analytics.com https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://accounts.google.com; font-src 'self'; media-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'" always;
```

Cuando actives AdSense habrá que ampliarla con los dominios de anuncios de Google.

## Copias de seguridad de Supabase

El plan gratuito de Supabase no permite descargar copias. `scripts/respaldo-supabase.sh` guarda cada noche una copia de la base de datos en el VPS (datos de la web, cuentas y lista de archivos) y conserva los últimos 30 días.

1. Instala el cliente de PostgreSQL 17, que debe ser de la misma versión o superior a la de Supabase (para Ubuntu y Debian, sigue las instrucciones de postgresql.org).
2. Crea `/www/wwwroot/tuvozlaboral.com/.env.respaldo` con la cadena de conexión de Supabase. Está en Connect → **Session pooler**, porque la conexión directa solo funciona por IPv6:
   ```
   SUPABASE_DB_URL=postgresql://postgres.TU-PROYECTO:CONTRASEÑA@aws-0-REGION.pooler.supabase.com:5432/postgres
   ```
   Protégelo con `chmod 600 .env.respaldo`. Está en `.gitignore` y Nginx no lo sirve, porque solo publica `dist/`.
3. Prueba a mano: `bash scripts/respaldo-supabase.sh`. Las copias quedan en `/www/backup/tuvozlaboral`.
4. Prográmalo en aaPanel → Cron → «Shell script», cada día a las 3:00:
   ```bash
   cd /www/wwwroot/tuvozlaboral.com && bash scripts/respaldo-supabase.sh >> /www/wwwlogs/tuvozlaboral-respaldo.log 2>&1
   ```

**Restaurar** (en un proyecto nuevo o tras un error), con cuidado:

```bash
pg_restore --no-owner --no-privileges --clean --if-exists -d "$SUPABASE_DB_URL" /www/backup/tuvozlaboral/tuvozlaboral-AAAA-MM-DD-HHMM.dump
```

Las imágenes de portada de las guías no van en esta copia: están en Supabase Storage.
