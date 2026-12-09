import { describe, it, expect } from 'vitest';
import { arrangeComponentColumns } from '@/components/work-orders/workOrderComponentColumns';
const f = (key: string) => ({ key, path: `COMPONENTS[].${key}`, label: `COMPONENTS[].${key}` }) as any;
describe('component columns', () => {
  it('orders configured fields in SAP layout and keeps extras', () => {
    const cols = arrangeComponentColumns([f('PRODUCTTYPE'), f('MENGE'), f('ITEMNO'), f('MATNR'), f('LGORT'), f('BDTER'), f('CUSTOM')]);
    expect(cols.slice(0, 5).map(c => c.label)).toEqual(['Item', 'Component', 'Description', 'Reqmt Qty', 'UM']);
    expect(cols[0].field?.key).toBe('ITEMNO');
    expect(cols.find(c => c.label === 'SLoc')?.field?.key).toBe('LGORT');
    expect(cols.map(c => c.label)).toEqual(['Item','Component','Description','Reqmt Qty','UM','IC','SLoc','Plnt','Operation No. *','Reservation Number','Reservation Item','Purchase Requisition','Requisition Item']);
    expect(cols.some(c => ['PRODUCTTYPE', 'BDTER'].includes(c.label))).toBe(false);
  });
});
