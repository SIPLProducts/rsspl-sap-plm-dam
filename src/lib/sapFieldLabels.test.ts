import { describe, it, expect } from 'vitest';
import { humanizeSapField } from './sapFieldLabels';
describe('humanizeSapField', () => {
  it('maps SAP acronyms', () => { expect(humanizeSapField('AUFNR')).toBe('Work Order'); expect(humanizeSapField('NOTIFICATION.PRIOK')).toBe('Priority'); });
  it('splits camelCase', () => { expect(humanizeSapField('notificationNumber')).toBe('Notification Number'); });
});

import { workOrderFieldLabel as woLabelForRevnr } from './sapFieldLabels';
describe('Work Order REVNR label', () => {
  it('shows Revision', () => { expect(woLabelForRevnr('REVNR')).toBe('Revision'); });
});

import { displayFieldLabel } from './sapFieldLabels';
describe('displayFieldLabel', () => {
  it('strips SAP key suffix', () => { expect(displayFieldLabel('Operation No. (VORNR)')).toBe('Operation No.'); expect(displayFieldLabel('Plant (WERKS) *')).toBe('Plant *'); });
  it('maps bare SAP keys', () => { expect(displayFieldLabel('AUFNR')).toBe('Order Number'); expect(displayFieldLabel('SPECIAL_STOCK')).toBe('Special Stock'); });
  it('keeps normal labels and acronyms', () => { expect(displayFieldLabel('Description')).toBe('Description'); expect(displayFieldLabel('Mean Time To Repair (MTTR)')).toBe('Mean Time To Repair (MTTR)'); });
});
