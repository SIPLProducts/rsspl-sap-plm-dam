import { describe, it, expect } from 'vitest';
import { normalizeFunctionalLocationF4Options } from '@/lib/sapFunctionalLocationF4';
import { workOrderF4Field } from '@/components/shared/SapF4PickerButton';

describe('Work Order Main Work Center F4', () => {
  it('maps header work center keys only', () => {
    expect(workOrderF4Field('VAPLZ')).toBe('arbpl');
    expect(workOrderF4Field('ARBPL')).toBeNull();
  });
  it('reads arbpl code/text and skips blank codes', () => {
    const body = JSON.stringify({ arbpl: [{ code: '', text: 'Employes' }, { code: '3750CI', text: 'CIVIL DEPARTMENT' }] });
    expect(normalizeFunctionalLocationF4Options(body, 'arbpl')).toEqual([{ value: '3750CI', text: 'CIVIL DEPARTMENT' }]);
  });
});
