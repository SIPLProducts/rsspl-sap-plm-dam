import { describe, it, expect, vi, beforeEach } from 'vitest';

const select = vi.fn();
const getSession = vi.fn(async () => ({ data: { session: null } }));
const insert = vi.fn();
vi.mock('@/lib/demoAdminSession', () => ({ withDemoAdmin: (fn: () => unknown) => fn() }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { auth: { getSession: () => getSession() }, rpc: async () => ({ data: false }), from: () => ({ select: (...a: unknown[]) => { select(...a); return { order: () => Promise.resolve({ data: [], error: null }) }; } }) },
}));

import { bulkInsertSapConfigs, fetchSapConfigs, invalidateSapSettingsReads, sapConfigIdentityKey } from '@/lib/sapConfig';

describe('API Settings reads', () => {
  beforeEach(() => { select.mockClear(); invalidateSapSettingsReads(); });

  it('makes one server request for reads started together', async () => {
    await Promise.all([fetchSapConfigs(), fetchSapConfigs(), fetchSapConfigs()]);
    expect(select).toHaveBeenCalledTimes(1);
  });

  it('reads fresh after a settings write clears the cache', async () => {
    await fetchSapConfigs();
    invalidateSapSettingsReads();
    await fetchSapConfigs();
    expect(select).toHaveBeenCalledTimes(2);
  });

  it('never adds default APIs while sign-in is not ready', async () => {
    await expect(bulkInsertSapConfigs([{ name: 'RL Create', method: 'POST' }])).rejects.toThrow();
    expect(insert).not.toHaveBeenCalled();
  });

  it('never adds default APIs for a non-admin', async () => {
    getSession.mockResolvedValueOnce({ data: { session: { user: { id: 'u1' } } } } as never);
    await expect(bulkInsertSapConfigs([{ name: 'RL Create', method: 'POST' }])).rejects.toThrow();
    expect(insert).not.toHaveBeenCalled();
  });

  it('treats the same name, method and address as one API', () => {
    expect(sapConfigIdentityKey(' RL Create ', 'post', '')).toBe(sapConfigIdentityKey('rl create', 'POST', ''));
    expect(sapConfigIdentityKey('RL Create', 'POST', '')).not.toBe(sapConfigIdentityKey('RL Create', 'GET', ''));
    expect(sapConfigIdentityKey('RL Create', 'POST', 'QAS')).not.toBe(sapConfigIdentityKey('RL Create', 'POST', ''));
  });
});
