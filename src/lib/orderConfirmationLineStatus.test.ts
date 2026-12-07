import { describe, it, expect } from 'vitest';
import { parseMassFetchResponse } from './sapOrderConfirmation';
import { buildMassCreatePayload } from './orderConfirmationMassCreate';
import { orderConfirmationStatus } from './orderConfirmationStatus';

const rows = [
  { ORDER: '1', OPERATION: '0010', HEADER_DATA: { SYSTEM_STATUS: 'JBFI MCNF REL CNF ORSP' }, CONFIRMATION_INPUT: { ACTUAL_WORK: 2 } },
  { ORDER: '1', OPERATION: '0020', HEADER_DATA: { SYSTEM_STATUS: 'PCNF REL MCNF' }, CONFIRMATION_INPUT: { ACTUAL_WORK: 3 } },
];

describe('per-line status', () => {
  it('keeps each operation its own SAP status', () => {
    const d: any = parseMassFetchResponse(JSON.stringify(rows));
    expect(orderConfirmationStatus(d.OPERATIONS[0].LINE_SYSTEM_STATUS)?.label).toBe('Confirmed');
    expect(orderConfirmationStatus(d.OPERATIONS[1].LINE_SYSTEM_STATUS)?.label).toBe('Partially Confirmed');
  });
  it('never sends the line status to SAP', () => {
    const d: any = parseMassFetchResponse(JSON.stringify(rows));
    const tpl = JSON.stringify({ ACTION: 'MASS_CREATE', ORDER: '', CONFIRMATIONS: [{ OPERATION: '', CONFIRMATION_INPUT: { ACTUAL_WORK: '' } }] });
    expect(JSON.stringify(buildMassCreatePayload(tpl, '1', d.OPERATIONS))).not.toContain('LINE_SYSTEM_STATUS');
  });
});
