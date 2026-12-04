import { describe, it, expect } from 'vitest';
import { normalizeWorkOrderF4Options } from './sapWorkOrderF4';
const body = JSON.stringify({ asnum: [{ value: '', label: '' }, { value: '000000000000000001', label: 'Laptop servicing' }, { value: '000000000000000002', label: 'S_JOINERY' }] });
describe('Work Order F4 asnum', () => {
  it('reads service numbers and skips the blank row', () => {
    expect(normalizeWorkOrderF4Options(body, 'asnum')).toEqual([{ value: '000000000000000001', text: 'Laptop servicing' }, { value: '000000000000000002', text: 'S_JOINERY' }]);
  });
});
