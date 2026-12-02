import { describe, it, expect } from 'vitest';
import { normalizeFunctionalLocationF4Options } from '@/lib/sapFunctionalLocationF4';
import { workOrderF4Field } from '@/components/shared/SapF4PickerButton';

describe('Work Order Planning Plant F4', () => {
  it('maps IWERK to the iwerk list', () => expect(workOrderF4Field('IWERK')).toBe('iwerk'));
  it('reads iwerk code/text', () => {
    const body = JSON.stringify({ iwerk: [{ code: '0001', text: 'Werk 0001' }] });
    expect(normalizeFunctionalLocationF4Options(body, 'iwerk')).toEqual([{ value: '0001', text: 'Werk 0001' }]);
  });
});
