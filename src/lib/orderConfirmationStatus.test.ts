import { describe, it, expect } from 'vitest';
import { orderConfirmationStatus } from './orderConfirmationStatus';
describe('orderConfirmationStatus', () => {
  it('CNF is Confirmed', () => expect(orderConfirmationStatus('JBFI REL CNF MCNF ORSP')?.label).toBe('Confirmed'));
  it('PCNF is Partially Confirmed', () => expect(orderConfirmationStatus('PCNF JBFI TECO MCNF')?.label).toBe('Partially Confirmed'));
  it('other is blank', () => expect(orderConfirmationStatus('REL MCNF')).toBeNull());
});
