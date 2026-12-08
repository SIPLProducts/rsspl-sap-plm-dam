import { describe, it, expect } from 'vitest';
import { buildChangeWorkOrderPayload } from '@/lib/sapWorkOrderChange';

const template = { AUFNR: '',
  OPERATIONS: [{ OP_ACT: '', ACTIVITY: '', ARBPL: '', WERKS: '', STEUS: '', LTXA1: '', WORKHOURS: 0 }],
  COMPONENTS: [{ COM_ACT: '', ITEMNO: '', MATNR: '', LGORT: '', MENGE: 0 }] };
const config = { name: 'Change Work Order', status: 'Active', method: 'PUT', endpointPath: '/dam/workorder/order', bodyTemplate: JSON.stringify(template), bodyRootKey: '' } as any;
const sapOps = [{ ACTIVITY: '10', ARBPL: '3750EL', WERKS: '3750', STEUS: 'PM01', LTXA1: 'A', WORKHOURS: 0.3 },
  { ACTIVITY: '20', ARBPL: '3750EL', WERKS: '3750', STEUS: 'PM01', LTXA1: 'B', WORKHOURS: 0.3 }];
const sap = { AUFNR: '210000000336', OPERATIONS: sapOps, COMPONENTS: [{ ITEMNO: '10', MATNR: 'M1', LGORT: 'GNST', MENGE: 1 }] };
const screenRows = { ...sap,
  OPERATIONS: [...sapOps, { ACTIVITY: '0030', ARBPL: '3750EL', WERKS: '3750', STEUS: 'PM01', LTXA1: 'TEST556789', WORKHOURS: 0 }],
  COMPONENTS: [...sap.COMPONENTS, { ITEMNO: '0020', MATNR: 'M2', LGORT: '', MENGE: 2 }] };

const p = buildChangeWorkOrderPayload(config, {
  OrderNumber: '210000000336', SapResponse: sap, ConfiguredPayload: screenRows,
  Edits: { componentRows: [undefined as any, { LGORT: 'GNST' }] },
  Operations: [{ OperationNumber: '10', OperationText: 'A', WorkHours: 0.3 }, { OperationNumber: '20', OperationText: 'B', WorkHours: 0.3 },
    { OperationNumber: '0030', OperationText: 'TEST556789', WorkHours: 0.5 }],
  Components: [{ ItemNumber: '10', ComponentNumber: 'M1', Quantity: 1 }, { ItemNumber: '0020', ComponentNumber: 'M2', Quantity: 2 }],
} as any) as any;

describe('Change Work Order sends every line its own entered values', () => {
  it('3rd (new) operation keeps Work Center, Plant and Control Key', () => {
    expect(p.OPERATIONS[2]).toMatchObject({ OP_ACT: 'CREATE', ACTIVITY: '0030', ARBPL: '3750EL', WERKS: '3750', STEUS: 'PM01', WORKHOURS: 0.5 });
  });
  it('untouched existing operations stay blank', () => {
    expect(p.OPERATIONS.slice(0, 2).map((o: any) => o.OP_ACT)).toEqual(['', '']);
  });
  it('cell edit on the 2nd component line is sent', () => {
    expect(p.COMPONENTS[1]).toMatchObject({ COM_ACT: 'CREATE', LGORT: 'GNST' });
  });
});
