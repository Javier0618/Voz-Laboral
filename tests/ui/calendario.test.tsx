// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import CalendarioPage from '../../src/pages/herramientas/Calendario';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('muestra el vencimiento del 15 de febrero y el festivo del 12 de julio al elegir 2027', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-03T12:00:00Z'));
  render(<MemoryRouter><CalendarioPage /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: '2027' }));
  expect(screen.getByRole('heading', { name: 'Calendario laboral 2027' })).toBeTruthy();
  const cesantias = screen.getByText('Último día para consignar tus cesantías').closest('li')!;
  expect(within(cesantias).getByText('15')).toBeTruthy();
  expect(within(cesantias).getByText('lunes')).toBeTruthy();
  const url = within(cesantias).getByRole('link', { name: /Google Calendar/ }).getAttribute('href')!;
  expect(new URL(url).searchParams.get('dates')).toBe('20270215/20270216');
  const festivo = screen.getByText(/Festivo: Nuestra Señora del Rosario de Chiquinquirá/).closest('li')!;
  expect(within(festivo).getByText('12')).toBeTruthy();
  expect(within(festivo).getByText('lunes')).toBeTruthy();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Ocultar festivos' }));
  expect(screen.queryByText(/Festivo: Nuestra Señora del Rosario de Chiquinquirá/)).toBeNull();
  expect(screen.getByText('Último día para consignar tus cesantías')).toBeTruthy();
});
