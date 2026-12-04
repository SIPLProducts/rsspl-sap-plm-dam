import { describe, it, expect } from 'vitest';
import { normalizeWorkOrderF4Options } from '@/lib/sapWorkOrderF4';
import { workOrderF4Field } from '@/components/shared/SapF4PickerButton';

describe('Work Order Revision F4', () => {
  it('reads revnr value/label rows from the SAP reply', () => {
    const body = JSON.stringify({ revnr: [{ value: '00000001', label: 'Revision Nr. 1' }, { value: 'PM2026', label: 'revision test for pm' }] });
    expect(normalizeWorkOrderF4Options(body, 'revnr')).toEqual([{ value: '00000001', text: 'Revision Nr. 1' }, { value: 'PM2026', text: 'revision test for pm' }]);
  });
  it('the REVNR box uses the revnr picker', () => {
    expect(workOrderF4Field('REVNR')).toBe('revnr');
  });
});
