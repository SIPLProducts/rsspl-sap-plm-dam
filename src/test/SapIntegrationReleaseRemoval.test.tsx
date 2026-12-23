import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

const calls = vi.hoisted(() => ({ from: vi.fn(), invoke: vi.fn(), fetchConfigs: vi.fn(async () => []), seed: vi.fn(async () => undefined) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: calls.from, functions: { invoke: calls.invoke } } }));
vi.mock('@/lib/sapConfig', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/lib/sapConfig')>(),
  fetchSapConfigs: calls.fetchConfigs,
  fetchSapSystems: vi.fn(async () => []),
  fetchMiddlewareSettings: vi.fn(async () => ({})),
  bulkInsertSapConfigs: calls.seed,
}));

import SapIntegration from '@/pages/SapIntegration';

afterEach(cleanup);

it('opens API Settings without release history reads, release writes or login probes', async () => {
  render(<MemoryRouter><SapIntegration /></MemoryRouter>);
  await waitFor(() => expect(calls.fetchConfigs).toHaveBeenCalledTimes(2));
  expect(screen.getByRole('button', { name: 'Add API Configuration' })).toBeEnabled();
  expect(screen.getByRole('tab', { name: 'SAP Systems' })).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: 'Middleware Configuration' })).toBeInTheDocument();
  expect(calls.from).not.toHaveBeenCalled();
  expect(calls.invoke).not.toHaveBeenCalled();
  // Missing-default initialization is independent of the removed release mechanism.
  expect(calls.seed).toHaveBeenCalledTimes(1);
});