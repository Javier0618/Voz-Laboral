#!/usr/bin/env node
// Uso: node scripts/verificar-publicacion.mjs /derechos/guia/ [/derechos/otra/]
// Verifica la respuesta inicial, no el DOM que React actualiza ni el índice de Google.
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    url: { type: 'string', default: 'https://tuvozlaboral.com' },
    canonica: { type: 'string' },
    contiene: { type: 'string', multiple: true },
    'verificar-404': { type: 'boolean' },
  },
});

const base = new URL(values.url).origin;
const canon = new URL(values.canonica ?? base).origin;
const guia = /^\/derechos\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/;
const exigidos = (values.contiene || []).map((par) => {
  const separador = par.indexOf('=');
  if (separador < 1 || !positionals.includes(par.slice(0, separador)) || !par.slice(separador + 1)) {
    throw new Error('--contiene exige una ruta verificada y un texto no vacío: /derechos/guia/=texto');
  }
  return [par.slice(0, separador), par.slice(separador + 1)];
});
if (!positionals.length || positionals.some((ruta) => !guia.test(ruta))) {
  throw new Error('Especifica rutas canónicas de artículos: /derechos/slug/');
}
const decodificar = (s) => s.replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, k) =>
  ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" }[k]));
const texto = (s) => decodificar(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
function atributos(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)]
    .map((m) => [m[1].toLowerCase(), decodificar(m[3] ?? m[4])]));
}
async function leer(ruta) {
  const r = await fetch(base + ruta, {
    redirect: 'manual',
    headers: { 'Cache-Control': 'no-cache' },
    signal: AbortSignal.timeout(15000),
  });
  return { status: r.status, cuerpo: await r.text(), tipo: r.headers.get('content-type') || '' };
}

const fallos = [];
function comprobar(ok, detalle) {
  if (!ok) fallos.push(detalle);
}

try {
  const [sitemap, home, ...paginas] = await Promise.all(
    ['/sitemap.xml', '/', ...positionals].map(leer),
  );
  const mapa = new Set([...sitemap.cuerpo.matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/g)].map((m) => decodificar(m[1])));
  const h1 = (html) => texto(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '');
  const h1Inicio = h1(home.cuerpo);
  comprobar(sitemap.status === 200 && mapa.size > 0, 'El sitemap no devolvió URLs con HTTP 200');
  comprobar(home.status === 200 && h1Inicio, 'La portada no devolvió su encabezado con HTTP 200');
  paginas.forEach(({ status, cuerpo, tipo }, index) => {
    const ruta = positionals[index];
    const canonicas = [...cuerpo.matchAll(/<link\b[^>]*>/gi)].map(([tag]) => atributos(tag))
      .filter((attrs) => attrs.rel?.toLowerCase() === 'canonical');
    const encabezado = h1(cuerpo);
    comprobar(status === 200 && /^text\/html\b/i.test(tipo), ruta + ' no devolvió HTML con HTTP 200');
    comprobar(canonicas.length === 1 && canonicas[0].href === canon + ruta, ruta + ' no declara su propia URL canónica única');
    comprobar(Boolean(encabezado) && encabezado !== h1Inicio, ruta + ' no tiene encabezado propio en el HTML inicial');
    comprobar(mapa.has(canon + ruta), ruta + ' no aparece en el sitemap');
    for (const [, fragmento] of exigidos.filter(([p]) => p === ruta)) {
      comprobar(texto(cuerpo.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')).includes(fragmento),
        ruta + ' no contiene el texto visible esperado: ' + fragmento);
    }
  });
  if (values['verificar-404']) {
    const { status } = await leer('/derechos/comprobacion-editorial-ruta-inexistente/');
    comprobar(status === 404, `La ruta de prueba inexistente respondió HTTP ${status}, no 404`);
  }
  if (fallos.length) {
    for (const fallo of fallos) console.error('✗ ' + fallo);
    process.exitCode = 1;
  } else {
    console.log(`✓ ${paginas.length} páginas verificadas en su HTML inicial y sitemap.`);
  }
} catch (error) {
  console.error('No se pudo verificar la publicación:', error.message);
  process.exitCode = 1;
}
