import { describe, it, expect } from 'vitest';
import { WORK_ORDER_CALCULATION_KEYS, calculationKeyOptions } from './workOrderCalculationKeys';
describe('calculation keys', () => {
  it('lists 0-3 in order', () => expect(WORK_ORDER_CALCULATION_KEYS.map(o => o.code)).toEqual(['0', '1', '2', '3']));
  it('keeps an unknown SAP value', () => expect(calculationKeyOptions('9').map(o => o.code)).toEqual(['0', '1', '2', '3', '9']));
});
