import { describe, expect, it } from 'vitest';
import { arrangeComponentColumns } from '@/components/work-orders/workOrderComponentColumns';
import { liveRowCellValue } from '@/components/work-orders/workOrderLiveRowValue';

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

  it('keeps response-only binding out of Create and Change column configuration', () => {
    expect(arrangeComponentColumns([]).some(col => col.aliases?.includes('WITHD_QUAN'))).toBe(false);
    expect(arrangeComponentColumns([], false).some(col => col.aliases?.includes('WITHD_QUAN'))).toBe(false);
  });
});