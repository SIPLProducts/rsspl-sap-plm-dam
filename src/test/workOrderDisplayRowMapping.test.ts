import { describe, it, expect } from 'vitest';
import { liveRowCellValue, liveRows } from '@/components/work-orders/workOrderLiveRowValue';
import { OPERATION_COLUMNS } from '@/components/work-orders/workOrderOperationColumns';
import { COMPONENT_COLUMNS } from '@/components/work-orders/workOrderComponentColumns';

const reply = {
  OPERATIONS: [{ ARBPL: '3750EL', WERKS: '3750', STEUS: 'PM03', LTXA1: 'ISOLATE AND REPLACE BEARING', ANZZL: 2, ARBEH: 'H', ACTIVITY: '10', WORKHOURS: 240.0, DAUNO: 8.0, DAUNORE: 'H', CALC_KEY: '' }],
  COMPONENTS: [{ ITEMNO: '10', ACTIVITY: '10', OPER_NO: '', MATNR: '400000123', LGORT: '', MENGE: 1.0, ITEM_CAT: 'L', MATXT: 'Shackle D-Type Cap:5 Ton', EINHEIT: 'NOS', BDTER: '0000-00-00', PLANT: '' }],
};
const op = (label: string) => liveRowCellValue(liveRows(reply, 'OPERATIONS')[0], OPERATION_COLUMNS.find(c => c.label.startsWith(label))!.aliases);
const comp = (label: string) => liveRowCellValue(liveRows(reply, 'COMPONENTS')[0], COMPONENT_COLUMNS.find(c => c.label.startsWith(label))!.aliases);

describe('Work Order Display row mapping', () => {
  it('fills operation columns from the SAP reply', () => {
    expect([op('Work Unit'), op('No. of Capacities'), op('Duration (DAUNO)'), op('Duration Unit')]).toEqual(['H', '2', '8', 'H']);
    expect(op('Calculation Key')).toBe('');
  });
  it('fills component columns from the SAP reply', () => {
    expect([comp('Item'), comp('Component'), comp('Description'), comp('Reqmt Qty'), comp('UM'), comp('IC'), comp('Operation No.')])
      .toEqual(['10', '400000123', 'Shackle D-Type Cap:5 Ton', '1', 'NOS', 'L', '10']);
    expect(comp('SLoc')).toBe('');
  });
});
