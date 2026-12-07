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

const detailRow = {
  TXT04: 'CRTD PRC', STATUS: 'Created Pre-costed', AUFNR: '210000000015', AUART: 'ZM01',
  KTEXT: 'Maintenance Test', PRIOK: '1', QMNUM: '110000000035', IWERK: '3750',
  OPERATIONS: [{ ACTIVITY: '10', LTXA1: 'Replace bearing', LARNT: '', WORKHOURS: 16, ANZZL: 2, ARBEH: 'H', OFMNW: 0 }],
  COMPONENTS: [{ ITEMNO: '10', MATNR: '500000450', MATXT: 'Bearing', MENGE: 1, EINHEIT: 'NOS', ITEM_CAT: 'L' }],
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
      'STATUS', 'EQ_DESC', 'NEW_SAP_FIELD',
    ]));
  });

  it('formats blank and structured values consistently', () => {
    expect(formatWorkOrderDisplayValue('')).toBe('—');
    expect(formatWorkOrderDisplayValue(10)).toBe('10');
    expect(formatWorkOrderDisplayValue({ value: 'x' })).toBe('{"value":"x"}');
  });

  it('maps nested detail rows and retains their complete SAP values', () => {
    const [row] = normalizeWorkOrderRows(JSON.stringify([detailRow]));
    expect(row.Operations[0]).toMatchObject({ OperationNumber: '10', OperationText: 'Replace bearing', WorkHours: 16, NumberOfPersons: 2, Unit: 'H' });
    expect(row.Components[0]).toMatchObject({ ItemNumber: '10', ComponentNumber: '500000450', Description: 'Bearing', Quantity: 1, Unit: 'NOS' });
    expect(row.SapResponse?.OPERATIONS).toEqual(detailRow.OPERATIONS);
    expect(row.SapResponse?.COMPONENTS).toEqual(detailRow.COMPONENTS);
    const fields = buildWorkOrderDisplayFields([row]);
    expect(fields.map(field => field.sapParameter)).toEqual(expect.arrayContaining(['OPERATIONS[]', 'COMPONENTS[]']));
  });
});

import { buildWorkOrderDisplayFields as buildCols } from '@/lib/sapWorkOrders';
describe('work order list columns', () => {
  const rows = [{ SapResponse: { AUFNR: '1', QMNUM: '110', MATNR: 'M1', GAMNG: '5', KTEXT: 'x' } }] as any;
  const cols = buildCols(rows, [{ sapParameter: 'GAMNG', uiFieldName: 'Order Quantity' } as any]);
  it('labels QMNUM as Notification No.', () => {
    expect(cols.find(c => c.sapParameter === 'QMNUM')?.uiFieldName).toBe('Notification No.');
  });
  it('hides Material Number and Order Quantity', () => {
    const keys = cols.map(c => c.sapParameter);
    expect(keys).not.toContain('MATNR');
    expect(keys).not.toContain('GAMNG');
    expect(keys).toContain('KTEXT');
  });
});

import { describe as d2, it as i2, expect as e2 } from 'vitest';
d2('Work Order Actions column order', () => {
  i2('puts the seven requested columns first and keeps the rest in order', () => {
    const cols = buildCols([], [
      { sapParameter: 'AUFNR', uiFieldName: 'Order Number' },
      { sapParameter: 'ARBPL', uiFieldName: 'Work Center' },
      { sapParameter: 'AUART', uiFieldName: 'Order Type' },
      { sapParameter: 'TPLNR', uiFieldName: 'Location Number' },
      { sapParameter: 'PRIOK', uiFieldName: 'Priority' },
      { sapParameter: 'EQUNR', uiFieldName: 'Equipment Number' },
      { sapParameter: 'ERDAT', uiFieldName: 'Order Creation Date' },
      { sapParameter: 'STTXT', uiFieldName: 'System Status' },
      { sapParameter: 'KTEXT', uiFieldName: 'Order Description / Short Text' },
    ] as never);
    e2(cols.map(c => c.sapParameter)).toEqual(['AUART','AUFNR','KTEXT','STTXT','ERDAT','EQUNR','TPLNR','ARBPL','PRIOK']);
  });
});
