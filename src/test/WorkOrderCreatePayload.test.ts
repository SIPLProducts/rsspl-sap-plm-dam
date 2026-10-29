import { describe, expect, it } from 'vitest';
import { normalizeCreateWorkOrderPayload } from '@/lib/sapWorkOrderCreate';

describe('Create Work Order default payload', () => {
  it('uses the supplied SAP body shape', () => {
    const p = normalizeCreateWorkOrderPayload({}) as any;
    expect(p.AUART).toBe('ZM01');
    expect(p.VAPLZ).toBe('3750EL');
    expect(p.KOSTL).toBe('3750301100');
    expect(p.OPERATIONS).toHaveLength(1);
    expect(p.OPERATIONS[0].DAUNO).toBe(8);
    expect(p.COMPONENTS).toHaveLength(1);
    expect(p.COMPONENTS[0].EINHEIT).toBe('NOS');
  });
});
