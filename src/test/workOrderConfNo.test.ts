import { describe, it, expect } from 'vitest';
import { readOnlyOperationCell } from '@/pages/CreateWorkOrder';
const aliases = ['RUECK', 'CONF_NO', 'CONFIRMATION_NUMBER', 'CONF_NUMBER', 'CONFIRMATION'];
describe('Confirmation Number cell', () => {
  it('uses CONF_NO when RUECK is 0', () => expect(readOnlyOperationCell({ RUECK: 0, CONF_NO: 136009 }, aliases)).toBe('136009'));
  it('is blank when all are zero', () => expect(readOnlyOperationCell({ RUECK: 0, CONF_NO: 0 }, aliases)).toBe(''));
});
