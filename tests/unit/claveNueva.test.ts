import { afterEach, expect, it, vi } from 'vitest';
import { revisarClaveNueva } from '../../src/lib/claveNueva';

afterEach(() => { vi.unstubAllGlobals(); });
const ejemplo = 'prueba-local-ficticia-3759';

it('envía solo el prefijo sin sesión y distingue el relleno de un resultado positivo', async () => {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(ejemplo));
  const hex = Buffer.from(digest).toString('hex').toUpperCase();
  const consulta = vi.fn().mockResolvedValueOnce(new Response(hex.slice(5) + ':0\r\n'))
    .mockResolvedValueOnce(new Response(hex.slice(5) + ':14\r\n'));
  vi.stubGlobal('fetch', consulta);
  expect(await revisarClaveNueva(ejemplo)).toBeUndefined();
  expect(consulta).toHaveBeenCalledWith('/comprobar-clave/' + hex.slice(0, 5),
    expect.objectContaining({ credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' }));
  expect(await revisarClaveNueva(ejemplo)).toContain('filtraciones');
});

it('no acepta HTML, errores ni respuestas vacías como una verificación', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('<html>'))
    .mockResolvedValueOnce(new Response('', { status: 503 })).mockRejectedValueOnce(new Error('offline')));
  for (let i = 0; i < 3; i++) expect(await revisarClaveNueva(ejemplo)).toContain('intentarlo');
});
