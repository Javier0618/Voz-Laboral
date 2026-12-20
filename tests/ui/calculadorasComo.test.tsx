// Fase 5.2: cada calculadora explica su fórmula y enlaza a su guía.
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../src/lib/supabase', () => ({ isConfigured: true, supabase: {}, requireClient: () => ({}) }));
vi.mock('../../src/lib/api', () => ({
  listPublishedGuideSlugs: async () => casos.map(([, , ruta]) => ({ slug: ruta.split('/')[2] })),
}));

import Prima from '../../src/pages/calculadoras/Prima';
import Cesantias from '../../src/pages/calculadoras/Cesantias';
import SalarioNeto from '../../src/pages/calculadoras/SalarioNeto';
import PrestacionServicios from '../../src/pages/calculadoras/PrestacionServicios';
import Liquidacion from '../../src/pages/Liquidacion';

const casos = [
  ['prima', Prima, '/derechos/prima-de-servicios'],
  ['cesantías', Cesantias, '/derechos/cesantias-e-intereses'],
  ['salario neto', SalarioNeto, '/derechos/pago-del-salario'],
  ['prestación de servicios', PrestacionServicios, '/derechos/cuando-existe-contrato-de-trabajo'],
  ['liquidación', Liquidacion, '/derechos/liquidacion-al-terminar-el-contrato'],
] as const;

describe('calculadoras: cómo se calcula y guía', () => {
  it('prima usa el total en pesos y conserva por separado el promedio opcional', async () => {
    render(<MemoryRouter><Prima /></MemoryRouter>);
    await screen.findByRole('heading', { name: 'Lee la guía sobre este tema' });
    const calcular = screen.getByRole('button', { name: 'Calcular prima' });
    const resultado = within(document.getElementById('resultado')!);
    fireEvent.change(screen.getByLabelText(/Salario básico mensual/), { target: { value: '2000000' } });
    fireEvent.change(screen.getByLabelText(/Te corresponde auxilio/), { target: { value: 'no' } });
    const total = () => screen.getByLabelText(/Valor total de horas extra/);
    fireEvent.change(total(), { target: { value: '600.000' } });
    fireEvent.click(calcular);
    expect(resultado.getByText('+$100.000')).toBeVisible();
    expect(resultado.getByText('$1.050.000')).toBeVisible();
    fireEvent.change(screen.getByLabelText(/Días laborados/), { target: { value: '90' } });
    expect(resultado.queryByText('$1.050.000')).toBeNull();
    fireEvent.click(calcular);
    expect(resultado.getByText('+$200.000')).toBeVisible();
    expect(resultado.getByText('$550.000')).toBeVisible();
    const modo = screen.getByRole('checkbox', { name: 'Ya tengo el promedio mensual' });
    fireEvent.click(modo);
    expect(resultado.queryByText('$550.000')).toBeNull();
    const promedio = screen.getByLabelText(/Promedio mensual de horas extra/);
    expect(promedio).toHaveValue('');
    fireEvent.change(promedio, { target: { value: '200000' } });
    fireEvent.click(calcular);
    expect(resultado.getByText('$550.000')).toBeVisible();
    fireEvent.click(modo);
    expect(total()).toHaveValue('600.000');
    fireEvent.change(total(), { target: { value: '' } });
    fireEvent.click(calcular);
    expect(resultado.getByText('$500.000')).toBeVisible();
  });

  it.each(casos)('%s muestra la fórmula y enlaza a su guía sin calcular antes', async (_n, Page, guia) => {
    render(<MemoryRouter><Page /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Cómo se calcula' })).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'Lee la guía sobre este tema' })).toBeTruthy();
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain(guia + '/');
    expect(hrefs).not.toContain('/derechos/renuncia-y-preaviso/');
  });
});
