import { describe, it, expect } from 'vitest';
import { recordTypeText } from '@/lib/orderConfirmationDisplay';
describe('recordTypeText', () => {
  it('I20 is partial', () => expect(recordTypeText('I20')).toBe('Partial Confirmation'));
  it('I40 is final', () => expect(recordTypeText('I40')).toBe('Final Confirmation'));
  it('shortens matching SAP partial text', () => expect(recordTypeText('I20', 'Time ticket PM partial confirmation')).toBe('Partial Confirmation'));
  it('shortens matching SAP final text', () => expect(recordTypeText('I40', 'Time ticket PM final confirmation')).toBe('Final Confirmation'));
  it('SAP text wins', () => expect(recordTypeText('I40', 'From SAP')).toBe('From SAP'));
  it('unknown is blank', () => expect(recordTypeText('X99')).toBe(''));
});
import { buildFetchDisplayOverview } from '@/lib/orderConfirmationDisplay';
describe('confirmation description', () => {
  it('reads description from each confirmation row', () => {
    const o = buildFetchDisplayOverview({ confirmations: [
      { operation: '0010', description: 'Operation Description test' },
      { confirmationNo: '136500', confirmationCounter: '1', description: 'Work pending yet to confirm', recordType: 'I20' },
    ] });
    expect(o?.operations[0].description).toBe('Operation Description test');
    expect(o?.operations[0].lines[0].description).toBe('Work pending yet to confirm');
  });
});
