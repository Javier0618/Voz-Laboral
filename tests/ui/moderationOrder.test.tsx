import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../src/lib/supabase', () => ({ isConfigured: true, supabase: {}, requireClient: () => ({}) }));
vi.mock('../../src/auth/AuthProvider', () => ({
  useAuth: () => ({ session: { user: { id: 'admin' } }, isModerator: true, isAdmin: true, loading: false }),
}));
vi.mock('../../src/lib/adminApi', async (original) => ({
  ...(await original<object>()),
  listGuides: async () => [
    { id: 'old', slug: 'old', title: 'Antigua popular', summary: 'Resumen', status: 'publicado', content_kind: 'legal',
      created_at: '2026-10-20T12:00Z', published_at: '2026-10-30T12:00Z', updated_at: '2026-12-03T12:00Z',
      legal_resource_sources: [], legal_resource_stats: { views: 100 } },
    { id: 'post', slug: 'post', title: 'Zeta: nota reciente', summary: 'Resumen', status: 'publicado', content_kind: 'informativa',
      created_at: '2026-10-28T12:00Z', published_at: '2026-12-02T12:00Z', updated_at: '2026-12-02T12:00Z',
      legal_resource_sources: [], legal_resource_stats: [{ views: 12 }] },
    { id: 'draft', slug: 'draft', title: 'Borrador nuevo', summary: 'Resumen', status: 'borrador', content_kind: 'legal',
      created_at: '2026-12-03T12:00Z', published_at: null, updated_at: '2026-12-03T12:00Z',
      legal_resource_sources: [], legal_resource_stats: null },
  ],
  listSearchGaps: async () => [],
  listGuideSuggestions: async () => [
    { id: 'older', title: 'Sugerencia antigua urgente', kind: 'nueva', status: 'nueva', priority: 'alta', reason: 'Motivo anterior',
      created_at: '2026-11-28T12:00Z', keywords: [], sources: [] },
    { id: 'recent', title: 'Sugerencia nueva', kind: 'nueva', status: 'nueva', priority: 'baja', reason: 'Motivo reciente',
      created_at: '2026-12-02T12:00Z', keywords: [], sources: [] },
  ],
}));
import Admin from '../../src/pages/Admin';

describe('organización editorial de Moderación', () => {
  it('ordena por primera publicación o creación, permite ordenar por visitas y filtrar por tipo', async () => {
    render(<MemoryRouter initialEntries={['/moderacion?tab=guias']}><Admin /></MemoryRouter>);
    const list = await screen.findByRole('list', { name: 'Publicaciones editoriales' });
    const titles = () => within(list).getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    const order = screen.getByRole('combobox', { name: 'Ordenar por' });
    expect(order).toHaveValue('recientes');
    expect(titles()).toEqual(['Borrador nuevo', 'Zeta: nota reciente', 'Antigua popular']);
    await userEvent.selectOptions(order, 'leidas');
    expect(titles()).toEqual(['Antigua popular', 'Zeta: nota reciente', 'Borrador nuevo']);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Tipo de publicación' }), 'informativa');
    expect(titles()).toEqual(['Zeta: nota reciente']);
  });

  it('muestra sugerencias nuevas primero, incluso si una anterior tiene más prioridad', async () => {
    render(<MemoryRouter initialEntries={['/moderacion?tab=sugerencias']}><Admin /></MemoryRouter>);
    const panel = await screen.findByRole('tabpanel', { name: 'Sugerencias' });
    await within(panel).findByRole('heading', { name: 'Sugerencia nueva' });
    expect(within(panel).getAllByRole('heading', { level: 3 }).map((h) => h.textContent))
      .toEqual(['Sugerencia nueva', 'Sugerencia antigua urgente']);
  });
});
