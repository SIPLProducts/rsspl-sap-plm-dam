import { describe, it, expect } from 'vitest';
import { getConfiguredWorkOrderFields } from '@/lib/sapWorkOrderCreate';

describe('work order field labels', () => {
  it('shows document descriptions but keeps SAP keys', () => {
    const fields = getConfiguredWorkOrderFields({ fields: [] } as never, { TPLNR: '', INGPR: '', GSTRP: '' });
    const byKey = Object.fromEntries(fields.map(f => [f.key, f]));
    expect(byKey.TPLNR.label).toBe('Functional Location');
    expect(byKey.INGPR.label).toBe('Planner Group');
    expect(byKey.GSTRP.label).toBe('Basic Start Date');
    expect(byKey.TPLNR.path).toContain('TPLNR');
  });
});
