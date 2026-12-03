import { queries } from '@testing-library/dom';
import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error módulo .mjs sin tipos
import { htmlDeInicio } from '../../scripts/prerender.mjs';

const template = '<!doctype html><html lang="es-CO"><head><title>TuVozLaboral</title></head><body><div id="root"></div></body></html>';
const guide = { path: '/derechos/licencias-remuneradas/', title: 'Licencias remuneradas' };
const calculator = { path: '/calculadoras/prima/', title: 'Calculadora de prima' };
let insertedStyle: HTMLElement | null;

afterEach(() => {
  insertedStyle?.remove();
  document.body.replaceChildren();
});

function withoutApp(links = [guide, calculator]) {
  // No hay scripts ejecutables, hojas de estilo externas ni montaje de React.
  const html: string = htmlDeInicio(template, links, 'https://tuvozlaboral.com');
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const initialStyle = parsed.head.querySelector<HTMLElement>('style#vl-inicio-critico');
  expect(initialStyle).not.toBeNull();
  expect(parsed.querySelector('link[rel="stylesheet"]')).toBeNull();
  expect(parsed.querySelector('script[type="module"]')).toBeNull();
  insertedStyle = document.head.appendChild(initialStyle!);
  document.body.append(...Array.from(parsed.body.children));
  return parsed;
}

describe('Primera vista de la portada sin JavaScript', () => {
  it('pinta el encabezado y el hero de marca con CSS crítico del HTML', () => {
    withoutApp();
    const heading = queries.getByRole(document.body, 'heading', { level: 1, name: 'Conoce tus derechos laborales en Colombia.' });
    const header = queries.getByRole(document.body, 'banner');
    expect(queries.getByRole(header, 'link', { name: 'TuVozLaboral, inicio' }).getAttribute('href')).toBe('/');
    expect(getComputedStyle(heading).color).toBe('rgb(255, 255, 255)');
    expect(getComputedStyle(heading.parentElement!.parentElement!).display).toBe('grid');
    expect(getComputedStyle(header.firstElementChild!).display).toBe('flex');
    expect(insertedStyle!.textContent).toContain('--vl-intro-brand:#0f2440');
    expect(insertedStyle!.textContent).toContain('@media(min-width:75rem)');
  });

  it('conserva el índice como navegación visible y usable desde el documento inicial', () => {
    const parsed = withoutApp();
    const main = queries.getByRole(document.body, 'main');
    expect(queries.getByRole(document.body, 'link', { name: 'Saltar al contenido' }).getAttribute('href')).toBe('#' + main.id);
    expect(queries.getByRole(main, 'link', { name: 'Ver guías laborales' }).getAttribute('href')).toBe('/derechos/');
    const guides = queries.getByRole(main, 'navigation', { name: 'Guías laborales' });
    const tools = queries.getByRole(main, 'navigation', { name: 'Secciones y herramientas' });
    expect(queries.getByRole(guides, 'link', { name: guide.title }).getAttribute('href')).toBe(guide.path);
    expect(queries.getByRole(tools, 'link', { name: calculator.title }).getAttribute('href')).toBe(calculator.path);
    expect(parsed.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://tuvozlaboral.com/');
    expect(parsed.head.querySelector('#vl-jsonld')?.textContent).toContain('"@type":"WebSite"');
  });
});
