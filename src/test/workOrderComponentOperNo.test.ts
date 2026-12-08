import { describe, it, expect } from 'vitest';
import { applyWorkOrderComponentOperNos, missingComponentOperNo } from '@/lib/workOrderComponentOperNo';
describe('component OPER_NO', () => {
  it('sends entered operation number per row', () => {
    const p = { COMPONENTS: [{ ITEMNO: '10', OPER_NO: '', COM_ACT: 'CHANGE' }, { ITEMNO: '20', COM_ACT: 'CREATE' }] };
    applyWorkOrderComponentOperNos(p, ['10', '20']);
    expect(p.COMPONENTS.map((r: any) => r.OPER_NO)).toEqual(['10', '20']);
  });
  it('flags a blank operation number', () => {
    expect(missingComponentOperNo(['10', ' '])).toBe(1);
    expect(missingComponentOperNo(['10'])).toBe(-1);
  });
});

describe('component operation key in ACTIVITY shape', () => {
  it('writes into ACTIVITY when the row has no OPER_NO', () => {
    const p: any = { COMPONENTS: [{ ACTIVITY: '', MATNR: 'M' }] };
    applyWorkOrderComponentOperNos(p, ['0010']);
    expect(p.COMPONENTS[0]).toEqual({ ACTIVITY: '0010', MATNR: 'M' });
  });
  it('still reports a component with no operation', () => {
    expect(missingComponentOperNo(['0010', ''])).toBe(1);
  });
});
