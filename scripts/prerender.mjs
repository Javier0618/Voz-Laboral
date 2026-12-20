// Genera el HTML inicial de cada guía con su título, descripción, imagen y
// dirección propios. WhatsApp, Facebook, LinkedIn y algunos buscadores no
// ejecutan JavaScript: sin esto, al compartir una guía se ve la información
// genérica del sitio. La web se monta igual encima (el contenido lo pone React).

import { publicPath } from '../src/lib/publicPath.mjs';
import { homeCriticalCss } from './prerender-home.mjs';
import { ayudas, etiquetaVerificacion } from '../src/lib/ayudaLaboral.mjs';
import { utilityContent } from './prerender-utility.mjs';

const MARCA = 'TuVozLaboral';

/** Solo los archivos del bucket público "guias" del proyecto Supabase se
 * entregan con el dominio del sitio; el resto de URLs permanece intacto. */
function publicGuideImageUrl(url) {
  const origin = 'https://izzpirqqqwdvwbndnuql.supabase.co/storage/v1/object/public/guias/';
  return typeof url === 'string' && url.startsWith(origin)
    ? 'https://tuvozlaboral.com/storage/v1/object/public/guias/' + url.slice(origin.length)
    : url;
}

const attr = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const text = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');

function setMeta(html, key, kind, value) {
  const re = new RegExp(`(<meta ${kind}="${key}" content=")[^"]*(")`);
  return re.test(html)
    ? html.replace(re, `$1${attr(value)}$2`)
    : html.replace('</head>', `    <meta ${kind}="${key}" content="${attr(value)}" />\n  </head>`);
}


/** Convierte el Markdown público a HTML semántico, sin insertar HTML sin escapar. */
function inlineHtml(value) {
  const input = String(value ?? '');
  const token = /(!?\[([^\]]*)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*)/g;
  let html = '';
  let start = 0;
  for (const match of input.matchAll(token)) {
    html += text(input.slice(start, match.index));
    if (match[4] !== undefined) {
      html += '<strong>' + text(match[4]) + '</strong>';
    } else {
      const href = match[3];
      // Solo URLs internas y enlaces web; nunca javascript:, data: u otros esquemas.
      if (/^(\/(?!\/)|https?:\/\/)/i.test(href)) {
        const label = text(match[2]);
        html += match[1].startsWith('!')
          ? '<img src="' + attr(publicGuideImageUrl(href)) + '" alt="' + attr(match[2]) + '" loading="lazy">'
          : '<a href="' + attr(publicPath(href)) + '">' + label + '</a>';
      } else {
        html += text(match[0]);
      }
    }
    start = match.index + match[0].length;
  }
  return html + text(input.slice(start));
}

function renderContent(markdown) {
  const html = [];
  let list = null;
  let paragraph = [];
  const endParagraph = () => {
    if (paragraph.length) html.push('<p>' + inlineHtml(paragraph.join(' ')) + '</p>');
    paragraph = [];
  };
  const endList = () => {
    if (list) html.push('</' + list + '>');
    list = null;
  };
  for (const raw of String(markdown ?? '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { endParagraph(); endList(); continue; }
    const heading = /^(#{2,3})\s+(.+)$/.exec(line);
    if (heading) {
      endParagraph(); endList();
      const tag = heading[1].length === 2 ? 'h2' : 'h3';
      html.push('<' + tag + '>' + inlineHtml(heading[2]) + '</' + tag + '>');
      continue;
    }
    const image = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line);
    if (image) {
      endParagraph(); endList();
      html.push('<figure>' + inlineHtml(line) + '</figure>');
      continue;
    }
    const item = /^([-*]|\d+\.)\s+(.+)$/.exec(line);
    if (item) {
      endParagraph();
      const tag = /^\d/.test(item[1]) ? 'ol' : 'ul';
      if (list !== tag) { endList(); html.push('<' + tag + '>'); list = tag; }
      html.push('<li>' + inlineHtml(item[2]) + '</li>');
      continue;
    }
    if (line.startsWith('> ')) {
      endParagraph(); endList();
      html.push('<blockquote><p>' + inlineHtml(line.slice(2)) + '</p></blockquote>');
      continue;
    }
    endList();
    paragraph.push(line);
  }
  endParagraph(); endList();
  return html.join('\n');
}

/** Fecha legible en español de Colombia, como la muestra la página (src/lib/format.ts). */
function fecha(iso) {
  const d = iso ? new Date(String(iso).length === 10 ? iso + 'T12:00:00' : iso) : null;
  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' })
    : '';
}

/** Fechas de verificación y actualización: las mismas que React muestra en la ficha de la guía. */
function fechasGuia(g) {
  const partes = [];
  if (g.published_at && fecha(g.published_at)) {
    partes.push('Publicación: <time datetime="' + attr(g.published_at) + '">' + text(fecha(g.published_at)) + '</time>');
  }
  if (g.content_kind !== 'informativa' && g.last_verified_at && fecha(g.last_verified_at)) {
    partes.push(etiquetaVerificacion(g) + ': <time datetime="' + attr(String(g.last_verified_at).slice(0, 10)) + '">' + text(fecha(g.last_verified_at)) + '</time>');
  }
  if (g.updated_at && fecha(g.updated_at)) {
    partes.push('Última actualización: <time datetime="' + attr(String(g.updated_at).slice(0, 10)) + '">' + text(fecha(g.updated_at)) + '</time>');
  }
  return partes.length ? '<p>' + partes.join(' · ') + '</p>' : '';
}

function fuentesGuia(g) {
  const items = (g.legal_resource_sources ?? []).filter((s) => {
    try {
      const url = new URL(s.url);
      return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password && s.label?.trim();
    } catch { return false; }
  }).map((s) => {
    const consulta = fecha(s.accessed_at);
    return '<li><a href="' + attr(s.url) + '" rel="noopener noreferrer">' + text(s.label) + '</a> · '
      + text(s.publisher) + (consulta ? ' · Consulta registrada el ' + text(consulta) : '') + '</li>';
  });
  const heading = g.content_kind === 'informativa' ? 'Fuentes y referencias' : 'Fuentes oficiales';
  return items.length ? '<section id="fuentes"><h2>' + heading + '</h2><ol>' + items.join('') + '</ol></section>' : '';
}

function ayudaInicial(path) {
  const ayuda = ayudas[path.replace(/\/$/, '')];
  if (!ayuda) return '';
  const links = ayuda.enlaces.map(([label, url]) =>
    '<li><a href="' + attr(url) + '">' + text(label) + '</a></li>');
  return '<section><h2>' + text(ayuda.titulo) + '</h2>'
    + ayuda.textos.map((p) => '<p>' + text(p) + '</p>').join('')
    + '<ul>' + links.join('') + '</ul></section>';
}

function initialArticle(g) {
  return '<main class="page py-10"><article class="mx-auto max-w-prose">'
    + '<h1>' + text(g.title) + '</h1>'
    + '<p>' + text(g.summary) + '</p>'
    + fechasGuia(g)
    + renderContent(g.content)
    + fuentesGuia(g)
    + '</article></main>';
}

/**
 * @param {string} template HTML de dist/index.html
 * @param {{slug:string,title:string,summary:string,content?:string,cover_url?:string|null,cover_alt?:string|null,updated_at?:string,last_verified_at?:string|null,published_at?:string|null,content_kind?:string}} g
 * @param {string} site p. ej. https://tuvozlaboral.com
 */
export function htmlDeGuia(template, g, site) {
  const url = `${site}/derechos/${g.slug}/`;
  const titulo = `${g.title} · ${MARCA}`;
  const imagen = publicGuideImageUrl(g.cover_url) || `${site}/og-default.png`;
  let html = template.replace(/<title>[^<]*<\/title>/, `<title>${text(titulo)}</title>`);
  html = setMeta(html, 'description', 'name', g.summary);
  html = setMeta(html, 'og:type', 'property', 'article');
  html = setMeta(html, 'og:title', 'property', titulo);
  html = setMeta(html, 'og:description', 'property', g.summary);
  html = setMeta(html, 'og:url', 'property', url);
  html = setMeta(html, 'og:image', 'property', imagen);
  html = setMeta(html, 'twitter:title', 'name', titulo);
  html = setMeta(html, 'twitter:description', 'name', g.summary);
  html = setMeta(html, 'twitter:image', 'name', imagen);
  if (g.cover_url) {
    // Eliminar los metadatos de la portada genérica.
    html = html.replace(/\s*<meta property="og:image:(width|height|type|alt)"[^>]*>/g, '');
    const pathname = new URL(g.cover_url, site).pathname.toLowerCase();
    const mime = pathname.endsWith('.webp') ? 'image/webp'
      : pathname.endsWith('.png') ? 'image/png'
      : /\.jpe?g$/.test(pathname) ? 'image/jpeg' : null;
    if (mime) html = setMeta(html, 'og:image:type', 'property', mime);
    html = setMeta(html, 'og:image:alt', 'property', g.cover_alt?.trim() || g.title);
  }
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: g.title,
        description: g.summary,
        inLanguage: 'es-CO',
        mainEntityOfPage: url,
        image: [imagen],
        ...(g.published_at ? { datePublished: g.published_at } : {}),
        ...(g.updated_at ? { dateModified: g.updated_at } : {}),
        author: { '@type': 'Organization', name: MARCA },
        publisher: { '@type': 'Organization', name: MARCA },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Guías', item: `${site}/derechos/` },
          { '@type': 'ListItem', position: 2, name: g.title, item: url },
        ],
      },
    ],
  };
  const extra = `    <link rel="canonical" href="${attr(url)}" />\n    <script type="application/ld+json" id="vl-jsonld">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n  </head>`;
  html = html.replace('</head>', extra);
  // Incluye el artículo en el HTML inicial. React sustituye este contenido al
  // montar la aplicación; los buscadores que no ejecutan JS pueden leerlo.
  return html.replace('<div id="root"></div>', '<div id="root">' + initialArticle(g) + '</div>');
}


/** HTML inicial específico de las calculadoras para buscadores sin JavaScript. */
export function htmlDeCalculadora(template, info, site) {
  // Las calculadoras pregeneradas son directorios con index.html.
  const url = site + info.path + '/';
  const titulo = info.title + ' · ' + MARCA;
  let html = template.replace(/<title>[^<]*<\/title>/, '<title>' + text(titulo) + '</title>');
  html = setMeta(html, 'description', 'name', info.description);
  html = setMeta(html, 'og:title', 'property', titulo);
  html = setMeta(html, 'og:description', 'property', info.description);
  html = setMeta(html, 'og:url', 'property', url);
  html = setMeta(html, 'twitter:title', 'name', titulo);
  html = setMeta(html, 'twitter:description', 'name', info.description);
  const structured = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: info.title,
    description: info.description,
    url,
    inLanguage: 'es-CO',
  };
  html = html.replace('</head>',
    '    <link rel="canonical" href="' + attr(url) + '" />\n'
    + '    <script type="application/ld+json" id="vl-jsonld">'
    + JSON.stringify(structured).replace(/</g, '\\u003c') + '</script>\n  </head>');
  // React reemplaza este contenido al iniciarse; sin JS se conservan el
  // encabezado y enlaces internos reales de las secciones informativas.
  const links = Array.isArray(info.links) ? info.links.filter((link) =>
    /^\/(?!\/)[a-zA-Z0-9/_-]+\/?$/.test(link.path)) : [];
  const nav = links.length ? '<nav aria-label="Más contenidos"><h2>Explorar contenidos relacionados</h2><ul>'
    + links.map((link) => '<li><a href="' + attr(publicPath(link.path)) + '">'
      + text(link.title) + '</a></li>').join('') + '</ul></nav>' : '';
  return html.replace('<div id="root"></div>',
    '<div id="root"><main class="page py-10"><h1>'
    + text(info.title) + '</h1><p>' + text(info.description) + '</p>'
    + ayudaInicial(info.path)
    + renderContent(utilityContent.get(info.path.replace(/\/$/, '')) ?? '')
    + nav + '</main></div>');
}


/**
 * Índice navegable del contenido público disponible incluso sin JavaScript.
 * React sustituye este HTML al iniciar la aplicación, sin duplicar páginas.
 * Solo acepta rutas internas absolutas de la propia web.
 */
export function htmlDeInicio(template, links, site) {
  const valid = links.filter((item) => item.path !== '/'
    && /^\/[a-zA-Z0-9/_-]+\/?$/.test(item.path));
  const guideLinks = valid.filter((item) => item.path.startsWith('/derechos/') && item.path !== '/derechos/');
  const otherLinks = valid.filter((item) => !guideLinks.includes(item));
  const makeList = (items) => '<ul>' + items.map((item) =>
    '<li><a href="' + attr(publicPath(item.path)) + '">' + text(item.title) + '</a></li>'
  ).join('\n') + '</ul>';
  const directory = (label, items) => items.length
    ? '<nav aria-label="' + attr(label) + '"><h2>' + text(label) + '</h2>' + makeList(items) + '</nav>'
    : '';
  const content = `<div class="vl-inicio">
    <a class="vl-inicio-skip" href="#contenido">Saltar al contenido</a>
    <header class="vl-inicio-dark"><div class="vl-inicio-inner vl-inicio-header">
      <a href="/" class="vl-inicio-logo" aria-label="TuVozLaboral, inicio">Tu<span>Voz</span>Laboral</a>
      <nav aria-label="Principal"><a href="/derechos/">Guías</a> <a href="/calculadoras/">Calculadoras</a></nav>
    </div></header>
    <main id="contenido" tabindex="-1">
      <section class="vl-inicio-dark" aria-labelledby="vl-inicio-titulo"><div class="vl-inicio-inner vl-inicio-hero">
        <div>
          <p class="vl-inicio-eyebrow">Para trabajadores en Colombia</p>
          <h1 id="vl-inicio-titulo">¿Te pagaron bien este mes?</h1>
          <p class="vl-inicio-lead">Ten a mano tu desprendible de nómina. Revisa tu salario y tus prestaciones en diez preguntas o compara directamente las cifras con nuestras calculadoras.</p>
          <div class="vl-inicio-actions"><a href="/herramientas/diagnostico/">Revisar mi pago</a><a href="/calculadoras/">Ver calculadoras</a></div>
        </div>
        <nav class="vl-inicio-figure" aria-label="Resolver una duda laboral">
          <strong>¿Qué quieres comprobar?</strong>
          <dl>
            <dt><a href="/calculadoras/vigilantes/">Turnos</a></dt><dd>Separa las horas antes y después de medianoche.</dd>
            <dt><a href="/calculadoras/cesantias/">Cesantías</a></dt><dd>Compara el extracto del fondo y la nómina.</dd>
            <dt><a href="/herramientas/cartas/solicitud-de-vacaciones/">Vacaciones</a></dt><dd>Prepara tu solicitud con las fechas de salida y regreso.</dd>
          </dl>
          <a href="/derechos/">Ver guías laborales</a>
        </nav>
      </div></section>
      <div class="vl-inicio-inner vl-inicio-link-section">` +
      directory('Secciones y herramientas', otherLinks) + directory('Guías laborales', guideLinks) +
      '</div></main></div>';
  const canonical = site.replace(/\/$/, '') + '/';
  // Identidad del sitio para Google: nombre del sitio y organización.
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': canonical + '#sitio', name: MARCA, url: canonical, inLanguage: 'es-CO', publisher: { '@id': canonical + '#organizacion' } },
      { '@type': 'Organization', '@id': canonical + '#organizacion', name: MARCA, url: canonical, logo: canonical + 'icon-512.png' },
    ],
  };
  const withOgUrl = setMeta(template, 'og:url', 'property', canonical);
  return withOgUrl.replace('</head>', '    <style id="vl-inicio-critico">' + homeCriticalCss + '</style>\n    <link rel="canonical" href="' + attr(canonical) + '" />\n'
    + '    <script type="application/ld+json" id="vl-jsonld">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>\n  </head>')
    .replace('<div id="root"></div>', '<div id="root">' + content + '</div>');
}
