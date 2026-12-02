import { describe, it, expect } from 'vitest';
import { lineNetValue, servicesTotal } from '@/lib/workOrderServiceTotals';
describe('service totals', () => {
  it('net = qty x gross', () => expect(lineNetValue('2', '500')).toBe('1000'));
  it('total sums lines', () => expect(servicesTotal([{ MENGE: '2', BRTWR: '500' }, { MENGE: '3', BRTWR: '10.5' }])).toBe('1031.5'));
  it('blank/invalid gives blank and counts 0', () => { expect(lineNetValue('', '5')).toBe(''); expect(servicesTotal([{ MENGE: 'x', BRTWR: '5' }, { MENGE: '1', BRTWR: '2' }])).toBe('2'); });
  it('rounds to 2 decimals', () => expect(lineNetValue('3', '0.333')).toBe('1'));
});
