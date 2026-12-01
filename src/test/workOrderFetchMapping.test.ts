import { describe, it, expect } from 'vitest';
import { sapTableRows, pickByAliases, workOrderSapTables } from '@/components/work-orders/workOrderPresentation';

const reply = {
  COST_OVER_VIEW: { TOTAL_COSTS_ACT: 0, TOTAL_COSTS_PLAN: 1025.6, TOTAL_COSTS_EST: 0, CURRENCY: 'INR', COST_DET: [
    { VALUE_CATEGORY: 'Spares Costs', COSTS_ACT: 0, COSTS_PLAN: 25.6, COSTS_EST: 0, CURRENCY: 'INR' },
    { VALUE_CATEGORY: 'External Service Costs', COSTS_ACT: 0, COSTS_PLAN: 1000, COSTS_EST: 0, CURRENCY: 'INR' }] },
  OBJECT_LIST: [{ COUNTER: 1, FUNCT_LOC: '3750-RDFPIT', EQUIPMENT: '100000100', NOTIF_NO: '110000000677', EQUIDESCR: 'RDF CRANE 31' }],
};
const col = (title: string, label: string) => workOrderSapTables.find(t => t.title === title)!.columns.find(c => c.label === label)!.aliases;

describe('Work Order fetch reply mapping', () => {
  it('cost overview reads COST_DET rows plus a total', () => {
    const rows = sapTableRows(pickByAliases(reply, workOrderSapTables.find(t => t.title === 'Cost overview')!.aliases));
    expect(rows).toHaveLength(3);
    expect(pickByAliases(rows[1], col('Cost overview', 'Planned costs'))).toBe(1000);
    expect(rows[2].COSTS_PLAN).toBe(1025.6);
  });
  it('object list reads the new keys', () => {
    const rows = sapTableRows(pickByAliases(reply, ['OBJECT_LIST']));
    expect(pickByAliases(rows[0], col('Object List', 'Equipment'))).toBe('100000100');
    expect(pickByAliases(rows[0], col('Object List', 'Notification'))).toBe('110000000677');
  });
});
