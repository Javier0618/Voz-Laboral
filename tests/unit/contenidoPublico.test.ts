import { describe, it, expect } from 'vitest';
import { ayudas, plazoFondo } from '../../src/lib/ayudaLaboral.mjs';
import { calcularCesantias } from '../../src/lib/cesantias';
import { calcularTurnos, calcularPorDias } from '../../src/lib/nomina';
import { calendarioLaboral, generarIcs } from '../../src/lib/calendarioLaboral';
import { seoPageFor } from '../../src/lib/seoPages.mjs';
// @ts-expect-error Script de generación sin declaración TypeScript.
import { htmlDeCalculadora, htmlDeGuia } from '../../scripts/prerender.mjs';

const shell = '<html><head><title>Prueba</title></head><body><div id="root"></div></body></html>';
const host = 'https://tuvozlaboral.com';
const turno = (dia: string) => ({ fecha: '2026-12-' + dia, entrada: '18:00', salida: '06:00', descansoMin: 0 });

describe('Ejemplos públicos reproducibles', () => {
  it.each([[360, 4000000, 480000], [180, 2000000, 120000]])('cesantías para %i días', (dias, monto, intereses) => {
    const r = calcularCesantias({ salarioBase: 4000000, promedioVariables: 0, diasTrabajadosAnio: dias, incluyeAuxilioTransporte: false });
    expect(r.cesantias).toBe(monto);
    expect(r.interesesCesantias).toBe(intereses);
    expect(r.fechaLimiteFondo).toContain(plazoFondo);
    expect(r.fechaLimiteFondo).toContain('siguiente día hábil');
    expect(r.fechaLimiteFondo).not.toContain('antes del 14');
  });
  it.each([['07', 6], ['14', 0]] as const)('turno de doce horas que empieza el %s de diciembre', (dia, festivas) => {
    const r = calcularTurnos([turno(dia)], 10000, { modo: 'diario', horasJornada: 8 }, 0);
    expect(r.horasTrabajadas).toBe(12);
    expect(r.horas.RDN + r.horas.RDD + r.horas.HEDN + r.horas.HEDD).toBeCloseTo(festivas);
  });
  it('separa la base de tres jornadas del pago neto', () => {
    const turnos = ['07', '09', '11'].map(dia => ({ ...turno(dia), entrada: '08:00', salida: '16:00' }));
    const r = calcularPorDias({ turnos, valorDia: 90000, horasJornada: 8, cotizacion: 'ordinaria', otrosIngresos: 0, otrosDescuentos: 0 });
    expect(r.dias).toBe(3);
    expect(r.devengados.find(x => x.clave === 'jornadas')?.valor).toBe(270000);
  });
  it('conserva recordatorios y distingue los apartes devueltos', () => {
    const fechas = calendarioLaboral(2027);
    expect(new Date('2027-02-14T00:00:00Z').getUTCDay()).toBe(0);
    const feb = fechas.find(f => f.fecha === '2027-02-14')!;
    expect(feb.titulo).toMatch(/Recordatorio/);
    expect(feb.detalle).toContain('antes del 15 de febrero del año siguiente');
    expect(feb.detalle).toContain('siguiente día hábil');
    const abril = fechas.find(f => f.fecha === '2027-04-01')!;
    expect(abril.detalle).toMatch(/resolutivo primero.*subsanación/);
    expect(generarIcs([feb, abril], host)).not.toMatch(/Último día|Empieza el nuevo sistema/);
  });
});

describe('Información antes de ejecutar JavaScript', () => {
  it('distingue una verificación histórica y compara los días en Colombia', () => {
    const guia = { slug: 'ejemplo', title: 'Ejemplo', summary: 'Texto', content: 'Texto', last_verified_at: '2026-11-01' };
    const html = (hora: string) => htmlDeGuia(shell, { ...guia, updated_at: '2026-11-02T' + hora + ':00Z' }, host);
    expect(html('04:59')).toContain('Última verificación registrada');
    expect(html('05:00')).toContain('Verificación anterior a esta edición');
  });
  it('distingue los intereses del servicio doméstico y el descanso pactado', () => {
    const dias = calendarioLaboral(2027);
    expect(dias.find(d => d.fecha === '2027-01-30')?.titulo).toContain('servicio doméstico');
    expect(calendarioLaboral(2026).some(d => d.fecha === '2026-01-30')).toBe(false);
    expect(dias.find(d => d.fecha === '2027-07-01')?.detalle).toContain('pacto escrito');
  });
  it.each(Object.entries(ayudas))('expone el contenido compartido de %s', (path, ayuda) => {
    const html = htmlDeCalculadora(shell, seoPageFor(path), host);
    expect(html).toContain(ayuda.titulo);
    for (const texto of ayuda.textos) expect(html).toContain(texto);
    for (const [, href] of ayuda.enlaces) expect(html).toContain('href="' + href + '"');
  });
  it('incluye solo referencias web, escapa los datos y no inventa verificaciones', () => {
    const html = htmlDeGuia(shell, {
      slug: 'ejemplo', title: 'Guía', summary: 'Resumen', content: 'Cuerpo', last_verified_at: null,
      legal_resource_sources: [
        { label: 'Entidad <prueba>', url: 'https://example.org/guia?a=1&b=2', publisher: '<em>P</em>', accessed_at: '2026-11-02' },
        { label: 'Ocultar', url: 'javascript:alert(1)' },
        { label: 'Ocultar', url: 'https://usuario:clave@example.org' },
      ],
    }, host);
    expect(html).toContain('https://example.org/guia?a=1&amp;b=2');
    expect(html).toContain('Entidad &lt;prueba>');
    expect(html).toContain('Consulta registrada el 2 de noviembre de 2026');
    expect(html).not.toMatch(/Ocultar|Última verificación registrada|<em>P/);
  });
});
