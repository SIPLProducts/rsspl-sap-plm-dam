import { describe, it, expect, vi, beforeEach } from 'vitest';

const select = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ select: (...a: unknown[]) => { select(...a); return { order: () => Promise.resolve({ data: [], error: null }) }; } }) },
}));

import { fetchSapConfigs, invalidateSapSettingsReads, sapConfigIdentityKey } from '@/lib/sapConfig';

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

  it('treats the same name, method and address as one API', () => {
    expect(sapConfigIdentityKey(' RL Create ', 'post', '/x')).toBe(sapConfigIdentityKey('rl create', 'POST', '/x'));
    expect(sapConfigIdentityKey('RL Create', 'POST', '/x')).not.toBe(sapConfigIdentityKey('RL Create', 'GET', '/x'));
  });
});
