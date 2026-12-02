import { describe, it, expect } from 'vitest';
import { blankVisibleRowValues } from '@/pages/CreateWorkOrder';
describe('Create Work Order blank defaults', () => {
  it('blanks visible operation/component values but keeps numbers and hidden keys', () => {
    const out = blankVisibleRowValues({ OPERATIONS: [{ ACTIVITY: '0010', ARBEI: 8, ANZZL: 2, DAUNO: 8, KTSCH: 'K1' }], COMPONENTS: [{ ITEMNO: '0010', MENGE: 1, EINHEIT: 'EA' }] });
    expect(out.OPERATIONS).toEqual([{ ACTIVITY: '0010', ARBEI: '', ANZZL: '', DAUNO: '', KTSCH: 'K1' }]);
    expect(out.COMPONENTS).toEqual([{ ITEMNO: '0010', MENGE: '', EINHEIT: '' }]);
  });
});
