import { describe, it, expect } from 'vitest';
import { normalizeWorkOrderF4Options } from '@/lib/sapWorkOrderF4';
import { workOrderF4Field } from '@/components/shared/SapF4PickerButton';

describe('Work Order Purchasing Organization F4', () => {
  it('reads ekorg rows, keeping codes with blank labels', () => {
    const body = JSON.stringify({ ekorg: [{ value: '0002', label: '' }, { value: '3000', label: 'REEL-Central POrg' }] });
    expect(normalizeWorkOrderF4Options(body, 'ekorg').map(o => o.value)).toEqual(['0002', '3000']);
  });
  it('the EKORG box uses the ekorg picker', () => {
    expect(workOrderF4Field('EKORG')).toBe('ekorg');
  });
});
