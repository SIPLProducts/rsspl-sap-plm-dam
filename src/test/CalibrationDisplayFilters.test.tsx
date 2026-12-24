import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Recording from '@/pages/CalibrationResultsRecordingDisplay';
import Decision from '@/pages/CalibrationUsageDecisionDisplay';

vi.mock('@/lib/userManagementService', () => ({ fetchPlants: async () => ({ ok: true, connected: true, message: '', plants: [{ code: '3750', name: 'Calibration Plant' }] }) }));
vi.mock('@/lib/sapConfig', () => ({ getActiveSapSystem: () => 'DEV' }));
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it.each([['Result Recording Display', Recording], ['Usage Decision Display', Decision]] as const)('%s keeps single-format dates and Plant F4 selection', async (_name, Page) => {
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><Page /></MemoryRouter></QueryClientProvider>);
  const filters = within(screen.getByRole('region', { name: 'Inspection lot filters' }));
  for (const label of ['From Date', 'To Date']) {
    expect(filters.getByLabelText(label)).toHaveAttribute('placeholder', 'DD-MM-YYYY');
    fireEvent.change(filters.getByLabelText(label), { target: { value: '24-12-2026' } });
    fireEvent.blur(filters.getByLabelText(label));
    expect(filters.getByLabelText(label)).toHaveValue('24-12-2026');
  }
  fireEvent.keyDown(filters.getByLabelText('Plant'), { key: 'F4' });
  fireEvent.click(await screen.findByRole('option', { name: '3750 – Calibration Plant' }));
  expect(filters.getByLabelText('Plant')).toHaveValue('3750');
  fireEvent.change(filters.getByLabelText('Plant'), { target: { value: '4000' } });
  expect(filters.getByLabelText('Plant')).toHaveValue('4000');
  fireEvent.click(filters.getByRole('button', { name: 'Choose Plant' }));
  expect(await screen.findByRole('option', { name: '3750 – Calibration Plant' })).toBeVisible();
});