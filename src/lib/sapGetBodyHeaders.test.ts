import { describe, it, expect } from 'vitest';
import { buildSapHeaders, type SapApiConfig } from '@/lib/sapConfig';

const base = { method: 'GET', authType: 'None' } as unknown as SapApiConfig;

describe('GET CSRF header', () => {
  it('omits token fetch for a GET that carries a body (Work Order Ftech)', () => {
    const h = buildSapHeaders({ ...base, bodyTemplate: '{"order":"210000000295"}' } as any);
    expect(h['X-CSRF-Token']).toBeUndefined();
  });
  it('keeps token fetch for a bodyless GET', () => {
    const h = buildSapHeaders({ ...base, bodyTemplate: '' } as any);
    expect(h['X-CSRF-Token']).toBe('Fetch');
  });
});
