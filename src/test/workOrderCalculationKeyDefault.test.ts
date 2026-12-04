import { describe, it, expect } from 'vitest';
import { blankVisibleRowValues, buildNewCreateOperationRow } from '@/pages/CreateWorkOrder';
import { buildCreateWorkOrderPayload } from '@/lib/sapWorkOrderCreate';
import { DEFAULT_WORK_ORDER_CALCULATION_KEY } from '@/lib/workOrderCalculationKeys';

const templateRow = {
  OP_ACT: 'CREATE', LARNT: '', ARBPL: '3750EL', WERKS: '3750', STEUS: 'PM03', LTXA1: 'ISOLATE AND REPLACE BEARING',
  ANZZL: 2, ARBEH: 'H', ACTIVITY: '0010', WORKHOURS: 8, VSTTXT: '', RUECK: '', OFMNW: 0, DAUNO: 8, DAUNORE: 'H', CALC_KEY: '',
};
const config = { bodyTemplate: JSON.stringify({ AUFNR: '', AUART: 'ZM01', OPERATIONS: [templateRow] }), bodyRootKey: '' } as any;
const screenOperation = [{ OperationNumber: '0010', OperationText: 'A', ActivityType: '', WorkHours: 8, NumberOfPersons: 1, Unit: 'H' }];

const operationRows = () => (blankVisibleRowValues({ OPERATIONS: [templateRow] }).OPERATIONS as Record<string, unknown>[]);const createPayload = (rows: Record<string, unknown>[]) => buildCreateWorkOrderPayload(config, {
  Operations: screenOperation, Components: [], ConfiguredPayload: { OPERATIONS: rows },
} as any) as any;

describe('Work Order Create Calculation Key default', () => {
  it('defaults to 2 (Calculate work)', () => {
    expect(DEFAULT_WORK_ORDER_CALCULATION_KEY).toBe('2');
  });

  it('blanked template rows start with 2', () => {
    expect(operationRows()[0].CALC_KEY).toBe('2');
  });

  it('an operation added with the Add button starts with 2', () => {
    expect(buildNewCreateOperationRow(templateRow, '0010').CALC_KEY).toBe('2');
  });

  it('sends 2 to SAP when the user leaves the default', () => {
    expect(createPayload(operationRows()).OPERATIONS[0].CALC_KEY).toBe('2');
  });

  it('sends the code the user picked instead of the default', () => {
    expect(createPayload(operationRows().map(row => ({ ...row, CALC_KEY: '0' }))).OPERATIONS[0].CALC_KEY).toBe('0');
  });

  it('sends nothing for the key when the template has no Calculation Key', () => {
    const { CALC_KEY: _templateCalcKey, ...templateWithoutKey } = templateRow;
    const rows = (blankVisibleRowValues({ OPERATIONS: [templateWithoutKey] }).OPERATIONS as Record<string, unknown>[]);
    expect('CALC_KEY' in rows[0]).toBe(false);
    expect('CALC_KEY' in createPayload(rows).OPERATIONS[0]).toBe(false);
  });
});
