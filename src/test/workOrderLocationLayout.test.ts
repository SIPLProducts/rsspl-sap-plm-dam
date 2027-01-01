import { describe, it, expect } from 'vitest';
import { workOrderSapSections } from '@/components/work-orders/workOrderPresentation';

describe('Work Order Organization and Location layout', () => {
  it('keeps every unique Organization and Location field in one section', () => {
    const section = workOrderSapSections.find(s => s.key === 'sap-organization')!;
    expect(section.title).toBe('Organization and Location');
    expect(section.slots.map(s => s.label)).toEqual(['Company Code', 'Controlling Area', 'Responsible CCtr', 'Profit Center', 'Object Class', 'Process Group', 'Main Plant', 'Maintenance Plant', 'Cost Center', 'ABC Indicator', 'Sort Field']);
    expect(workOrderSapSections.find(s => s.key === 'sap-location')).toBeUndefined();
    const aliases = section.slots.flatMap(slot => slot.aliases);
    expect(new Set(aliases).size).toBe(aliases.length);
  });
});
