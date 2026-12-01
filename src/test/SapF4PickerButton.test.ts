import { describe, it, expect } from 'vitest';
import { workOrderF4Field } from '@/components/shared/SapF4PickerButton';
describe('Work Order F4 field mapping', () => {
  it('maps Functional Location and Equipment keys to the Notification F4 fields', () => {
    expect(workOrderF4Field('TPLNR')).toBe('tplnr');
    expect(workOrderF4Field('equnr')).toBe('equnr');
    expect(workOrderF4Field('AUART')).toBeNull();
  });
});
