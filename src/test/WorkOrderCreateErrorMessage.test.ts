import { describe, it, expect } from 'vitest';
import { getSapCreateWorkOrderBusinessResult } from '@/lib/sapWorkOrderCreate';

describe('Create Work Order error message', () => {
  it('shows the error text instead of [object Object]', () => {
    const r = getSapCreateWorkOrderBusinessResult({ error: 'Invalid or missing x-proxy-secret' });
    expect(r.message).toBe('Invalid or missing x-proxy-secret');
  });
  it('never returns [object Object] for unknown objects', () => {
    const r = getSapCreateWorkOrderBusinessResult({ foo: 1 });
    expect(r.message).not.toContain('[object Object]');
  });
});
