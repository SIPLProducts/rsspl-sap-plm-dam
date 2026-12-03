import { describe, it, expect } from 'vitest';
import { workOrderSapSections } from '@/components/work-orders/workOrderPresentation';
describe('Additional Data SAP layout', () => {
  it('keeps SAP order and labels', () => {
    const org = workOrderSapSections.find(s => s.key === 'sap-organization')!;
    expect(org.slots.map(s => s.label)).toEqual(['Company Code', 'Controlling Area', 'Responsible CCtr', 'Profit Center', 'Object Class', 'Processing group', 'Maintenance Plant', 'WBS Element', 'Project Definition', 'Subnetwrk of/Oprtn.', 'Ref. Element PM/PS']);
    const cockpit = workOrderSapSections.find(s => s.key === 'sap-cockpit')!;
    expect(cockpit.slots.find(s => s.label === 'Prio.Manually Chgd')?.kind).toBe('checkbox');
  });
});
