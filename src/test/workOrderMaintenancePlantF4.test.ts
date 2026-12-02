import { describe, it, expect } from 'vitest';
import { normalizeFunctionalLocationF4Options } from '@/lib/sapFunctionalLocationF4';
import { workOrderF4Field } from '@/components/shared/SapF4PickerButton';

describe('Work Order Maintenance Plant F4', () => {
  it('maps SWERK to the swerk list', () => expect(workOrderF4Field('SWERK')).toBe('swerk'));
  it('reads swerk code/text', () => {
    const body = JSON.stringify({ swerk: [{ code: '', text: '' }, { code: '3750', text: 'Plant 3750' }] });
    expect(normalizeFunctionalLocationF4Options(body, 'swerk')).toEqual([{ value: '3750', text: 'Plant 3750' }]);
  });
});
