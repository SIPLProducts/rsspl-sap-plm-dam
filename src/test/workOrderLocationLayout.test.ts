import { describe, it, expect } from 'vitest';
import { workOrderSapSections } from '@/components/work-orders/workOrderPresentation';

describe('Work Order Location tab layout', () => {
  it('follows SAP Location data and Account assignment order', () => {
    const loc = workOrderSapSections.find(s => s.key === 'sap-location')!;
    const acc = workOrderSapSections.find(s => s.key === 'sap-account')!;
    expect(loc.slots.map(s => s.label)).toEqual(['MaintPlant', 'Location', 'Room', 'Plant Section', 'Work center', 'ABC Indicator', 'Sort Field']);
    expect(acc.slots.map(s => s.label)).toEqual(['Company Code', 'Asset', 'Business Area', 'Cost Center', 'WBS Element']);
    expect(acc.slots[1].pairAliases).toEqual(['ANLUN']);
    expect(acc.slots[3].inline?.aliases).toEqual(['KOKRS']);
  });
});
