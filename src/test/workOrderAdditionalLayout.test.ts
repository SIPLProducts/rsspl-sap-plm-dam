import { describe, it, expect } from 'vitest';
import { workOrderSapSections } from '@/components/work-orders/workOrderPresentation';
describe('Additional Data SAP layout', () => {
  it('keeps SAP order and labels', () => {
    const org = workOrderSapSections.find(s => s.key === 'sap-organization')!;
    expect(org.title).toBe('Organization and Location');
    expect(org.slots.map(s => s.label)).toEqual(['Company Code', 'Controlling Area', 'Responsible CCtr', 'Profit Center', 'Object Class', 'Process Group', 'Main Plant', 'Maintenance Plant', 'Cost Center', 'ABC Indicator', 'Sort Field']);
    expect(workOrderSapSections.find(s => s.key === 'sap-location')).toBeUndefined();
    expect(workOrderSapSections.find(s => s.key === 'sap-cockpit')).toBeUndefined();
  });
});
