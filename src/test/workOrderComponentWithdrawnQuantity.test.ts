import { describe, expect, it } from 'vitest';
import { arrangeComponentColumns } from '@/components/work-orders/workOrderComponentColumns';
import { liveRowCellValue } from '@/components/work-orders/workOrderLiveRowValue';
import { buildChangeWorkOrderPayload } from '@/lib/sapWorkOrderChange';

describe('component withdrawn quantity response binding', () => {
  const displayColumn = () => arrangeComponentColumns([], true).find(col => col.id === 'sap-component.withdrawn-quantity');

  it('reads the supplied WITHD_QUAN value from its own row without mutation', () => {
    const row = { WITHD_QUAN: 5.000, MENGE: 12 };
    const column = displayColumn();
    expect(column?.readOnly).toBe(true);
    expect(column?.field).toBeUndefined();
    expect(liveRowCellValue(row, column?.aliases ?? [])).toBe('5');
    expect(row).toEqual({ WITHD_QUAN: 5, MENGE: 12 });
    expect(liveRowCellValue({ WITHD_QUAN: 2 }, column?.aliases ?? [])).toBe('2');
  });

  it('preserves zero', () => {
    expect(liveRowCellValue({ WITHD_QUAN: 0 }, displayColumn()?.aliases ?? [])).toBe('0');
  });

  it('preserves returned decimal strings and handles case-insensitive keys', () => {
    expect(liveRowCellValue({ withd_quan: '5.000' }, displayColumn()?.aliases ?? [])).toBe('5.000');
  });

  it('does not invent a quantity when the response key is missing', () => {
    expect(liveRowCellValue({ MENGE: 5 }, displayColumn()?.aliases ?? [])).toBe('');
  });

  it('keeps response-only binding out of Create column configuration', () => {
    expect(arrangeComponentColumns([]).some(col => col.aliases?.includes('WITHD_QUAN'))).toBe(false);
    expect(arrangeComponentColumns([], false).some(col => col.aliases?.includes('WITHD_QUAN'))).toBe(false);
  });

  it('provides an unbound read-only column for loaded Change orders', () => {
    const columns = arrangeComponentColumns([], true);
    const quantity = columns.find(col => col.aliases?.includes('WITHD_QUAN'));
    expect(quantity?.readOnly).toBe(true);
    expect(quantity?.field).toBeUndefined();
    expect(liveRowCellValue({ WITHD_QUAN: 5.000 }, quantity?.aliases ?? [])).toBe('5');
  });

  const component = { ItemNumber: '0010', ComponentNumber: 'MAT-1', Description: 'Part', Quantity: 12, Unit: 'EA', ProductType: '', StorageLocation: '' };
  const baseline = { ITEMNO: '0010', MATNR: 'MAT-1', MATXT: 'Part', MENGE: 12, EINHEIT: 'EA', PRODUCTTYPE: '', LGORT: '', COM_ACT: '' };
  const templates = [
    { AUFNR: '', OPERATIONS: [], COMPONENTS: [baseline], SERVICES: [] },
    [{ number: '', itemno: '', material: '', req_quan: 0, matxt: '', einheit: '', producttype: '', str_loc: '' }],
  ];

  it.each(templates)('does not add returned WITHD_QUAN to a supported Change request', template => {
    const config = { bodyTemplate: JSON.stringify(template), bodyRootKey: '' };
    const save = (row: Record<string, unknown>) => buildChangeWorkOrderPayload(config, {
      OrderNumber: '210000000340', SapResponse: { COMPONENTS: [row] }, Components: [component],
    });
    const expected = save(baseline);
    const result = save({ ...baseline, WITHD_QUAN: 5.000 });
    expect(result).toEqual(expected);
    const rows = Array.isArray(result) ? result : (result as Record<string, unknown>).COMPONENTS;
    expect(Array.isArray(rows)).toBe(true);
    if (!Array.isArray(rows)) throw new Error('Expected component or legacy rows');
    for (const row of rows) expect(Object.keys(row).map(key => key.toUpperCase())).not.toContain('WITHD_QUAN');
  });
});