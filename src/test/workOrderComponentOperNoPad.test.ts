import { describe, it, expect } from 'vitest';
import { applyWorkOrderComponentOperNos, unknownComponentOperNo } from '@/lib/workOrderComponentOperNo';
describe('component Operation No.', () => {
  it('sends "10" as ACTIVITY "0010"', () => {
    const p: any = { COMPONENTS: [{ ACTIVITY: '' }] };
    applyWorkOrderComponentOperNos(p, ['10']);
    expect(p.COMPONENTS[0].ACTIVITY).toBe('0010');
  });
  it('blocks a component pointing to a missing operation', () => {
    expect(unknownComponentOperNo(['10'], ['0010'])).toBe(-1);
    expect(unknownComponentOperNo(['30'], ['0010', '0020'])).toBe(0);
  });
});
