import { describe, it, expect } from 'vitest';
import { EXTERNAL_FIELD_ALIASES } from '@/components/work-orders/OperationExternalDialog';
import { pickByAliases } from '@/components/work-orders/workOrderPresentation';
describe('Requisitioner / Tracking Number from SAP', () => {
  const row = { PREQ_NAME: 'RAVI', TRACKINGNO: 'TRK1' };
  it('maps PREQ_NAME and TRACKINGNO', () => {
    expect(pickByAliases(row, EXTERNAL_FIELD_ALIASES.AFNAM)).toBe('RAVI');
    expect(pickByAliases(row, EXTERNAL_FIELD_ALIASES.BEDNR)).toBe('TRK1');
  });
});
