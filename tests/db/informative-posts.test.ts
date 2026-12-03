// Se aplican las migraciones reales y se conserva la revisión jurídica.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { as, createDb, createUser, errorOf, type Db } from './harness';

let db: Db;
let admin: { id: string };
let reader: { id: string };
let postId: string;
let legalId: string;
const content = 'Contenido sustancial de prueba para distinguir correctamente ambos tipos de artículo.';

beforeAll(async () => {
  db = await createDb();
  admin = await createUser(db, { role: 'admin' });
  reader = await createUser(db);

  for (const kind of ['informativa', 'legal'] as const) {
    const result = await as(db, admin, () => db.query<{ id: string }>(
      "insert into public.legal_resources (slug,title,summary,content,content_kind) values ($1,'Artículo de prueba','Resumen suficientemente largo para el requisito.', $2,$1) returning id",
      [kind, content],
    ));
    if (kind === 'informativa') postId = result.rows[0].id;
    else legalId = result.rows[0].id;
  }
  await as(db, admin, () => db.query(
    "insert into public.legal_resource_sources (resource_id,label,publisher,url,accessed_at) values ($1,'Referencia prueba','Entidad', 'https://example.test/fuente', current_date), ($2,'Fuente oficial prueba','Entidad', 'https://example.test/norma', current_date)",
    [postId, legalId],
  ));
}, 60_000);
afterAll(async () => { await db?.close(); });

describe('publicación de notas informativas y guías jurídicas', () => {
  it('un post requiere revisión editorial, nunca el sello jurídico', async () => {
    expect(await errorOf(as(db, admin, () => db.query(
      "update public.legal_resources set status = 'publicado' where id = $1", [postId],
    )))).toMatch(/legal_resources_publish_requires_verification/);
    expect(await errorOf(as(db, admin, () => db.query(
      "update public.legal_resources set status = 'publicado', editorial_reviewed_at = current_date, last_verified_at = current_date where id = $1", [postId],
    )))).toMatch(/legal_resources_distinct_review_types/);
    const { affectedRows } = await as(db, reader, () => db.query(
      "update public.legal_resources set status = 'publicado', editorial_reviewed_at = current_date where id = $1", [postId],
    ));
    expect(affectedRows).toBe(0);
    await as(db, admin, () => db.query(
      "update public.legal_resources set status = 'publicado', editorial_reviewed_at = current_date where id = $1", [postId],
    ));
    const { rows } = await as(db, 'anon', () => db.query(
      'select content_kind, last_verified_at from public.legal_resources where id = $1', [postId],
    ));
    expect(rows).toEqual([{ content_kind: 'informativa', last_verified_at: null }]);
  });

  it('una guía jurídica no se puede publicar como revisada solo editorialmente', async () => {
    expect(await errorOf(as(db, admin, () => db.query(
      "update public.legal_resources set status = 'publicado' where id = $1", [legalId],
    )))).toMatch(/legal_resources_publish_requires_verification/);
    await as(db, admin, () => db.query(
      "update public.legal_resources set status = 'publicado', last_verified_at = current_date, verified_by = $2 where id = $1",
      [legalId, admin.id],
    ));
    const { rows } = await as(db, 'anon', () => db.query(
      'select content_kind, editorial_reviewed_at from public.legal_resources where id = $1', [legalId],
    ));
    expect(rows).toEqual([{ content_kind: 'legal', editorial_reviewed_at: null }]);
  });
});
