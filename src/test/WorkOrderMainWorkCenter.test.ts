import { describe, expect, it } from 'vitest';
import { normalizeWorkOrderRows } from '@/lib/sapWorkOrders';

describe('Work Order Main Work Center', () => {
  it('keeps the live alphanumeric GEWRK from SAP', () => {
    const rows = normalizeWorkOrderRows(JSON.stringify([{ AUFNR: '210000000280', GEWRK: '3750EL', IWERK: '3750' }]));
    expect(rows[0].WorkCenter).toBe('3750EL');
  });
});

describe('Work Order detail Main Work Center source', () => {
  it('detail reply exposes the work center code in VAPLZ, not numeric GEWRK', () => {
    const rows = normalizeWorkOrderRows(JSON.stringify([{ AUFNR: '210000000280', GEWRK: 3750, VAPLZ: '3750EL' }]));
    expect(rows[0].SapResponse?.VAPLZ).toBe('3750EL');
  });
});
