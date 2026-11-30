import { describe, it, expect } from 'vitest';
import { humanizeSapField } from './sapFieldLabels';
describe('humanizeSapField', () => {
  it('maps SAP acronyms', () => { expect(humanizeSapField('AUFNR')).toBe('Work Order'); expect(humanizeSapField('NOTIFICATION.PRIOK')).toBe('Priority'); });
  it('splits camelCase', () => { expect(humanizeSapField('notificationNumber')).toBe('Notification Number'); });
});
