import { describe, it, expect } from 'vitest';
import { arrangeComponentColumns } from '@/components/work-orders/workOrderComponentColumns';
const f = (key: string) => ({ key, path: `COMPONENTS[].${key}`, label: `COMPONENTS[].${key}` }) as any;
describe('component columns', () => {
  it('orders configured fields in SAP layout and keeps extras', () => {
    const cols = arrangeComponentColumns([f('PRODUCTTYPE'), f('MENGE'), f('ITEMNO'), f('MATNR'), f('LGORT'), f('BDTER'), f('CUSTOM')]);
    expect(cols.slice(0, 5).map(c => c.label)).toEqual(['Item', 'Component', 'Description', 'Lo...', 'Reqmt Qty']);
    expect(cols[0].field?.key).toBe('ITEMNO');
    expect(cols.find(c => c.label === 'SLoc')?.field?.key).toBe('LGORT');
    expect(cols.at(-1)?.label).toBe('CUSTOM');
    expect(cols.some(c => ['PRODUCTTYPE', 'BDTER'].includes(c.label))).toBe(false);
  });
});
