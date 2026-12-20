// Índice de guías: orden, filtros y agrupación editorial.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../src/lib/supabase', () => ({ isConfigured: true, supabase: {}, requireClient: () => ({}) }));

const guia = (slug: string, title: string, category_slug: string | null) => ({
  id: slug, slug, title, summary: 'Resumen de prueba suficientemente largo.', content: 'Contenido de prueba.',
  category_slug, disclaimer: '', last_verified_at: null, updated_at: '2026-11-01', cover_url: null, cover_alt: '',
});

vi.mock('../../src/lib/api', () => ({
  listLegalResources: () => Promise.resolve([
    guia('prima-de-servicios', 'Prima de servicios', 'pago-salarios'),
    guia('sindicatos-asociacion-y-huelga', 'Sindicatos y huelga', 'otras'),
    guia('reforma-laboral-ley-2466-que-cambio', 'Reforma laboral de 2025', 'contrato-condiciones'),
    guia('jornada-horas-extra-y-recargos', 'Jornada máxima', 'jornadas-descansos'),
  ]),
  listPublicGuideOrder: () => Promise.resolve([
    { resource_id: 'prima-de-servicios', published_at: '2026-10-29T18:00:00Z', views: 30 },
    { resource_id: 'sindicatos-asociacion-y-huelga', published_at: '2026-11-07T18:00:00Z', views: 7 },
    { resource_id: 'reforma-laboral-ley-2466-que-cambio', published_at: '2026-11-01T18:00:00Z', views: 30 },
    { resource_id: 'jornada-horas-extra-y-recargos', published_at: null, views: 2 },
  ]),
  listCategories: () => Promise.resolve([]),
  listPublishedGuideSlugs: () => Promise.resolve([{ slug: 'ejemplo' }]),
  listExperiences: () => Promise.resolve([]),
  getLegalResource: (slug: string) => Promise.resolve(guia(slug, 'Guía de prueba', null)),
  registerGuideView: vi.fn().mockResolvedValue(undefined),
}));

import Rights, { RightsArticle } from '../../src/pages/Rights';
import { registerGuideView } from '../../src/lib/api';

it('permite leer la guía cuando falla el contador de visitas', async () => {
  vi.mocked(registerGuideView).mockRejectedValueOnce(new Error('Contador bloqueado'));
  render(<MemoryRouter initialEntries={['/derechos/ejemplo/']}><Routes>
    <Route path="/derechos/:slug/" element={<RightsArticle />} />
  </Routes></MemoryRouter>);
  expect(await screen.findByRole('heading', { name: 'Guía de prueba', level: 1 })).toBeVisible();
  expect(registerGuideView).toHaveBeenCalledTimes(1);
  expect(registerGuideView).toHaveBeenCalledWith('ejemplo');
});

describe('índice de guías', () => {
  it('agrupa por temas editoriales con reformas primero y salario después de colectivos', async () => {
    render(<MemoryRouter initialEntries={['/derechos?orden=temas']}><Rights /></MemoryRouter>);
    await screen.findByRole('heading', { name: 'Reformas y novedades' });
    const h = screen.getAllByRole('heading', { level: 2 }).map((e) => e.textContent);
    const temas = h.filter((t) => ['Reformas y novedades', 'Jornada y descanso', 'Sindicatos y derechos colectivos', 'Salario y prestaciones'].includes(t ?? ''));
    expect(temas).toEqual(['Reformas y novedades', 'Jornada y descanso', 'Sindicatos y derechos colectivos', 'Salario y prestaciones']);
  });

  it('muestra lo más reciente por fecha de publicación y ordena por vistas al elegir Más leídas', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/derechos']}><Rights /></MemoryRouter>);
    await screen.findByText('Publicada el 7 de noviembre de 2026');
    const selector = screen.getByRole('combobox', { name: 'Ordenar por' });
    const first = () => within(document.querySelector('ol')!).getAllByRole('link')[0];
    expect(selector).toHaveValue('recientes');
    expect(first()).toHaveTextContent('Sindicatos y huelga');
    await user.selectOptions(selector, 'leidas');
    expect(first()).toHaveTextContent('Reforma laboral de 2025');
    expect(first()).toHaveTextContent('30 vistas');
    expect(within(document.querySelector('ol')!).getAllByRole('link')[1]).toHaveTextContent('Prima de servicios');
  });

  it('mantiene el filtro por tema cuando cambia el orden', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/derechos?tema=jornadas-descansos']}><Rights /></MemoryRouter>);
    const selector = await screen.findByRole('combobox', { name: 'Ordenar por' });
    await user.selectOptions(selector, 'leidas');
    expect(await screen.findByText('2 vistas')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Jornada y descanso' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('Prima de servicios')).not.toBeInTheDocument();
  });

  it('los enlaces antiguos con la categoría filtran por el tema equivalente', async () => {
    render(<MemoryRouter initialEntries={['/derechos?tema=jornadas-descansos']}><Rights /></MemoryRouter>);
    expect(await screen.findByText('1 de 4 guías')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Jornada y descanso' }).getAttribute('aria-pressed')).toBe('true');
  });
});
