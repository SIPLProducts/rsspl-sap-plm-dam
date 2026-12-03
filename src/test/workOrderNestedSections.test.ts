import { describe, it, expect } from 'vitest';
import { pickByAliases } from '@/components/work-orders/workOrderPresentation';
const reply = { BUKRS: '3116', ORG_DATA: { BUKRS: '9999', KOKRS: '1000', RESPCCTR: '3750302010' }, PLANNING: { TASK_LIST_TYPE: 'E' }, CONTROL_DATA: { CSTG_SHEET: 'Z001', NETWORK_PROFILE: 'RSPL', CHANGE_DATE: '0000-00-00' } };
describe('Work Order Fetch nested sections', () => {
  it('reads nested values', () => {
    expect(pickByAliases(reply, ['KOKRS'])).toBe('1000');
    expect(pickByAliases(reply, ['KOSTV', 'RESPCCTR'])).toBe('3750302010');
    expect(pickByAliases(reply, ['PLNTY', 'TASK_LIST_TYPE'])).toBe('E');
    expect(pickByAliases(reply, ['KALSM', 'CSTG_SHEET'])).toBe('Z001');
    expect(pickByAliases(reply, ['NETWORK_PROFILE'])).toBe('RSPL');
  });
  it('top-level keys win and blank dates are empty', () => {
    expect(pickByAliases(reply, ['BUKRS'])).toBe('3116');
    expect(pickByAliases(reply, ['CHANGE_DATE'])).toBe('');
  });
});
