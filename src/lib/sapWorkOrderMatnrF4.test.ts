import { describe, it, expect } from 'vitest';
import { normalizeWorkOrderF4Options } from './sapWorkOrderF4';
const body = JSON.stringify({ matnr: [{ value: '000000000000000253', label: 'AFRF1 PPE' }, { value: '000000000000000293', label: 'OR-LAT-1' }] });
describe('Work Order F4 matnr', () => {
  it('reads component materials from SAP', () => {
    expect(normalizeWorkOrderF4Options(body, 'matnr')).toEqual([{ value: '000000000000000253', text: 'AFRF1 PPE' }, { value: '000000000000000293', text: 'OR-LAT-1' }]);
  });
});
