// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { expect, it } from 'vitest';

it('usa la misma revisión para detectar cambios editoriales y publicar el sitemap y HTML', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tvl-sitemap-'));
  try {
    const mock = join(dir, 'catalogo.mjs');
    writeFileSync(mock, `
      globalThis.fetch = async (raw) => {
        const url = new URL(raw);
        if (process.env.SIMULAR_ERROR === '1') return new Response('', { status: 503 });
        if (url.pathname.endsWith('/list_experiences')) return Response.json([]);
        if (url.searchParams.get('status') !== 'eq.publicado') throw new Error('Falta el filtro editorial');
        const filas = JSON.parse(process.env.FILAS_PRUEBA);
        const desde = Number(url.searchParams.get('offset'));
        return Response.json(filas.slice(desde, desde + 1));
      };
    `);
    const existente = { slug: 'guia-existente', title: 'Guía existente', summary: 'Resumen de prueba', content: 'Contenido.', updated_at: '2026-12-01T00:00:00Z', published_at: '2026-12-01T00:00:00Z' };
    const post = { ...existente, slug: 'nuevo-post', title: 'Nuevo post informativo', content_kind: 'informativa', published_at: '2026-12-04T00:00:00Z' };
    function run(filas: Partial<typeof post>[], args: string[] = [], error = false) {
      return spawnSync(process.execPath, ['--import', pathToFileURL(mock).href, 'scripts/generar-sitemap.mjs', ...args], {
        encoding: 'utf8',
        env: { ...process.env, FILAS_PRUEBA: JSON.stringify(filas), SIMULAR_ERROR: error ? '1' : '0',
          SITEMAP_OUT: dir, SITEMAP_REQUIRE_DATA: '1', SITE_URL: 'https://tuvozlaboral.com',
          VITE_SUPABASE_URL: 'https://catalogo.example', VITE_SUPABASE_ANON_KEY: 'test' },
      });
    }
    const revision = (filas: Partial<typeof post>[]) => {
      const r = run(filas, ['--revision-editorial']);
      expect(r.status, r.stderr).toBe(0);
      return r.stdout.trim();
    };
    const anterior = revision([existente]);
    const actual = revision([existente, post]);
    expect(actual).toMatch(/^[a-f0-9]{64}$/);
    expect(actual).not.toBe(anterior);
    expect(revision([existente, { ...post, updated_at: '2026-12-05T00:00:00Z' }])).not.toBe(actual);
    writeFileSync(join(dir, 'index.html'), readFileSync('index.html'));
    const build = run([existente, post]);
    expect(build.status, build.stderr).toBe(0);
    expect(readFileSync(join(dir, '.revision-editorial'), 'utf8').trim()).toBe(actual);
    expect(readFileSync(join(dir, 'sitemap.xml'), 'utf8')).toContain('<loc>https://tuvozlaboral.com/derechos/nuevo-post/</loc>');
    expect(readFileSync(join(dir, 'derechos/index.html'), 'utf8')).toContain('href="/derechos/nuevo-post/"');
    expect(readFileSync(join(dir, 'derechos/nuevo-post/index.html'), 'utf8')).toContain('<h1>Nuevo post informativo</h1>');
    const spa = readFileSync(join(dir, 'spa.html'), 'utf8');
    const privateSpa = readFileSync(join(dir, 'spa-privada.html'), 'utf8');
    expect(spa).toContain('<title>TuVozLaboral</title>');
    expect(spa).not.toMatch(/<h1>|property="og:url"|name="robots"/);
    expect(privateSpa).toContain('name="robots" content="noindex, follow"');
    expect(run([existente, post], [], true).status).not.toBe(0);
    expect(run([], []).status).not.toBe(0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
