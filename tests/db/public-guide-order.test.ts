import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { as, createDb, createUser, errorOf, type Db } from './harness';

let db: Db;
let admin: { id: string };

beforeAll(async () => {
  db = await createDb();
  admin = await createUser(db, { role: 'admin' });
}, 60_000);
afterAll(async () => { await db?.close(); });

const makeGuide = (slug: string) => as(db, admin, async () => {
  const { rows: [r] } = await db.query<{ id: string }>(
    `insert into public.legal_resources (slug, title, summary, content)
      values ($1, 'Ejemplo de guía', 'Resumen para el índice de la prueba', repeat('Contenido de ejemplo. ', 4)) returning id`, [slug],
  );
  await db.query(`insert into public.legal_resource_sources (resource_id, label, publisher, url, accessed_at)
     values ($1, 'Fuente de prueba', 'Entidad oficial', 'https://example.com', current_date)`, [r.id]);
  return r.id;
});

describe('metadatos públicos del orden de guías', () => {
  it('devuelve solo guías publicadas con visitas totales, incluida la guía con cero vistas', async () => {
    const seen = await makeGuide('guia-con-vistas');
    const unseen = await makeGuide('guia-sin-vistas');
    const draft = await makeGuide('guia-no-publicada');
    await as(db, admin, () => db.query(
      `update public.legal_resources set status = 'publicado', last_verified_at = current_date where id in ($1, $2)`, [seen, unseen],
    ));
    await as(db, 'anon', () => db.query(`select public.register_guide_view('guia-con-vistas')`));
    await as(db, 'anon', () => db.query(`select public.register_guide_view('guia-no-publicada')`));
    const { rows } = await as(db, 'anon', () => db.query<{ resource_id: string; published_at: string; views: number }>(
      `select resource_id, published_at::text, views::int from public.public_guide_order()`,
    ));
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.resource_id === seen)).toMatchObject({ published_at: expect.any(String), views: 1 });
    expect(rows.find((r) => r.resource_id === unseen)).toMatchObject({ published_at: expect.any(String), views: 0 });
    expect(rows.some((r) => r.resource_id === draft)).toBe(false);
    expect(await errorOf(as(db, 'anon', () => db.query('select * from public.legal_resource_stats')))).toMatch(/permission denied/);
  });

  it('no cambia la primera publicación al editar, retirar ni volver a publicar', async () => {
    const id = await makeGuide('guia-republicada');
    const read = () => db.query<{ published_at: string | null }>(`select published_at::text from public.legal_resources where id = $1`, [id]);
    expect((await read()).rows[0].published_at).toBeNull();
    const publish = () => as(db, admin, () => db.query(
      `update public.legal_resources set status = 'publicado', last_verified_at = current_date where id = $1`, [id],
    ));
    await publish();
    const first = (await read()).rows[0].published_at;
    expect(first).not.toBeNull();
    await as(db, admin, () => db.query(`update public.legal_resources set title = 'Título editado', published_at = '2000-01-01' where id = $1`, [id]));
    await as(db, admin, () => db.query(`update public.legal_resources set status = 'archivado' where id = $1`, [id]));
    expect((await as(db, 'anon', () => db.query(`select * from public.public_guide_order() where resource_id = $1`, [id]))).rows).toHaveLength(0);
    await publish();
    expect((await read()).rows[0].published_at).toBe(first);
  });
});
