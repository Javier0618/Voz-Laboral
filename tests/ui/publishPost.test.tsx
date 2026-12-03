import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

const doubles = vi.hoisted(() => ({ getGuide: vi.fn(), setGuideStatus: vi.fn(), updateGuide: vi.fn() }));
vi.mock('../../src/lib/supabase', () => ({ isConfigured: true, supabase: {}, requireClient: () => ({}) }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ isAdmin: true, loading: false, session: { user: { id: 'admin-de-prueba' } } }) }));
vi.mock('../../src/lib/api', () => ({ listCategories: async () => [] }));
vi.mock('../../src/lib/adminApi', () => ({ ...doubles, addGuideSource: vi.fn(), deleteGuideSource: vi.fn(), guideViews: () => ({views: 0}), setGuideCover: vi.fn(), uploadGuideImage: vi.fn() }));

import GuideEditor from '../../src/pages/GuideEditor';
afterEach(() => { cleanup(); vi.clearAllMocks(); });

async function openEditor(kind: 'legal' | 'informativa') {
  doubles.getGuide.mockResolvedValue({
    id: 'guia-de-prueba', slug: 'guia-de-prueba', content_kind: kind, title: 'Un título de prueba',
    summary: 'Resumen suficientemente largo para el requisito de la prueba.',
    content: 'Texto de contenido suficientemente largo para publicar.',
    status: 'borrador', topic: '', updated_at: '2026-12-03', legal_resource_sources: [],
  });
  render(<MemoryRouter initialEntries={['/moderar/guia-de-prueba']}><Routes><Route path="/moderar/:id" element={<GuideEditor />} /></Routes></MemoryRouter>);
  await screen.findByRole('heading', { name: 'Un título de prueba' });
}

describe('Confirmación de publicaciones', () => {
  it('permite confirmar una nota informativa sin certificar revisión de abogado', async () => {
    await openEditor('informativa');
    fireEvent.click(screen.getByRole('button', {name: 'Publicar post'}));
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toContain('contrastaste las cifras');
    expect(dialog.textContent).not.toContain('abogado');
    fireEvent.click(within(dialog).getByRole('button', {name: 'Publicar post'}));
    expect(doubles.setGuideStatus).toHaveBeenCalledWith('guia-de-prueba', 'publicado', 'admin-de-prueba', 'informativa');
  });

  it('mantiene la confirmación de revisión de abogado para una guía jurídica', async () => {
    await openEditor('legal');
    fireEvent.click(screen.getByRole('button', {name: 'Publicar guía'}));
    expect((await screen.findByRole('dialog')).textContent).toContain('un abogado revisó');
    expect(doubles.setGuideStatus).not.toHaveBeenCalled();
  });
});
