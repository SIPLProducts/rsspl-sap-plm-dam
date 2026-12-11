import { describe, it, expect } from 'vitest';
import { recordTypeText } from '@/lib/orderConfirmationDisplay';
describe('recordTypeText', () => {
  it('I20 is partial', () => expect(recordTypeText('I20')).toBe('Time ticket PM partial confirmation'));
  it('I40 is final', () => expect(recordTypeText('I40')).toBe('Time ticket PM final confirmation'));
  it('SAP text wins', () => expect(recordTypeText('I40', 'From SAP')).toBe('From SAP'));
  it('unknown is blank', () => expect(recordTypeText('X99')).toBe(''));
});
