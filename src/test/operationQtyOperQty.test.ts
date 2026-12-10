import { describe, it, expect } from 'vitest';
import { firstNonBlank } from '@/pages/CreateWorkOrder';
describe('Operation Qty source', () => {
  const row = { OPER_QTY: '1.000', MEINS: 'AU', ANZZL: 0, ARBEH: 'STD' };
  it('prefers OPER_QTY over ANZZL', () => expect(firstNonBlank(row, ['OPER_QTY', 'MENGE', 'ANZZL'])).toBe('1.000'));
  it('prefers MEINS over ARBEH', () => expect(firstNonBlank(row, ['MEINS', 'MEINH', 'ARBEH'])).toBe('AU'));
});
