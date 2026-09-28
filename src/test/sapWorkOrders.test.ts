import { describe, expect, it } from 'vitest';
import {
  buildWorkOrderDisplayFields,
  formatWorkOrderDisplayValue,
  normalizeWorkOrderRows,
  workOrderValueAtPath,
} from '@/lib/sapWorkOrders';

const suppliedRow = {
  AUFNR: '700000400022', AUFART: 'RP02', AUFTEXT: 'Test breakdown Notification',
  ERDAT: '2025-11-27', GEWRK: 'ENGG', PRIOK: '', INGPR: 'ELE', EQUNR: '', IWERK: 'ZHD1',
  TPLNR: '7000-ZHD1-SS01', MATNR: '100021297', CO_MENGE: 10, STATUS: 'CRTD', EQ_DESC: '',
};

describe('Work Order display API', () => {
  it('normalizes the supplied response while retaining every raw field', () => {
    const [row] = normalizeWorkOrderRows(JSON.stringify([suppliedRow]));
    expect(row).toMatchObject({
      OrderNumber: '700000400022', OrderType: 'RP02', Description: 'Test breakdown Notification',
      CreatedDate: '2025-11-27', WorkCenter: 'ENGG', PlannerGroup: 'ELE', PlanningPlant: 'ZHD1',
      FunctionalLocation: '7000-ZHD1-SS01', Status: 'CRTD',
    });
    expect(row.SapResponse).toEqual(suppliedRow);
    expect(workOrderValueAtPath(row.SapResponse || {}, 'co_menge')).toBe(10);
  });

  it('supports common response wrappers and direct SAP status codes', () => {
    const [row] = normalizeWorkOrderRows(JSON.stringify({ d: { results: [{ ...suppliedRow, STATUS: 'TECO' }] } }));
    expect(row.Status).toBe('TECO');
  });

  it('keeps configured columns first and appends unexpected live fields', () => {
    const rows = normalizeWorkOrderRows(JSON.stringify([{ ...suppliedRow, NEW_SAP_FIELD: 'Live' }]));
    const fields = buildWorkOrderDisplayFields(rows, [
      { sapParameter: 'AUFNR', uiFieldName: 'Order Number' },
      { sapParameter: 'AUFTEXT', uiFieldName: 'Order Description / Short Text' },
    ]);
    expect(fields.slice(0, 2).map(field => field.sapParameter)).toEqual(['AUFNR', 'AUFTEXT']);
    expect(fields.map(field => field.sapParameter)).toEqual(expect.arrayContaining([
      'AUFART', 'ERDAT', 'GEWRK', 'PRIOK', 'INGPR', 'EQUNR', 'IWERK', 'TPLNR',
      'MATNR', 'CO_MENGE', 'STATUS', 'EQ_DESC', 'NEW_SAP_FIELD',
    ]));
  });

  it('formats blank and structured values consistently', () => {
    expect(formatWorkOrderDisplayValue('')).toBe('—');
    expect(formatWorkOrderDisplayValue(10)).toBe('10');
    expect(formatWorkOrderDisplayValue({ value: 'x' })).toBe('{"value":"x"}');
  });
});
