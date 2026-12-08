import { describe, it, expect } from 'vitest';
import { buildChangeWorkOrderPayload } from '@/lib/sapWorkOrderChange';

const template = { AUFNR: '', KTEXT: '',
  OPERATIONS: [{ OP_ACT: '', ACTIVITY: '', LTXA1: '', WORKHOURS: 0 }],
  COMPONENTS: [{ COM_ACT: '', ITEMNO: '', MATNR: '', MENGE: 0 }],
  SERVICES: [{ SER_ACT: '', ACTIVITY: '', SERVICE_NO: '', QUANTITY: 0, GROSS_PRICE: 0, CURRENCY: '', NET_VALUE: 0 }] };
const config = { name: 'Change Work Order', status: 'Active', method: 'PUT', endpointPath: '/dam/workorder/order', bodyTemplate: JSON.stringify(template), bodyRootKey: '' } as any;
const sap = { AUFNR: '210000000346',
  OPERATIONS: [{ ACTIVITY: '0010', LTXA1: 'A', WORKHOURS: 10 }, { ACTIVITY: '0020', LTXA1: 'B', WORKHOURS: 5 }],
  COMPONENTS: [{ ITEMNO: '0010', MATNR: 'M1', MENGE: 2 }, { ITEMNO: '0020', MATNR: 'M2', MENGE: 1 }],
  SERVICES: [{ ACTIVITY: '0010', SERVICE_NO: 'S1', QUANTITY: 20, GROSS_PRICE: 100, CURRENCY: 'INR', NET_VALUE: 1000 },
    { ACTIVITY: '0010', SERVICE_NO: 'S2', QUANTITY: 1, GROSS_PRICE: 5, CURRENCY: 'INR', NET_VALUE: 5 }] };
const build = (services: unknown[]) => buildChangeWorkOrderPayload(config, {
  OrderNumber: '210000000346', SapResponse: sap,
  Operations: [{ OperationNumber: '0010', OperationText: 'A', WorkHours: 10 }, { OperationNumber: '0030', OperationText: 'New', WorkHours: 1 }],
  Components: [{ ItemNumber: '0010', ComponentNumber: 'M1', Quantity: 3 }],
  OperationExternals: [{ SERVICES: JSON.stringify(services) }],
} as any) as any;

describe('Change Work Order per-line action keys', () => {
  const p = build([{ SRVPOS: 'S1', MENGE: '20', BRTWR: '100', WAERS: 'INR', NETWR: '1000' }]);
  it('untouched operation is blank, new is CREATE, removed is DELETE', () => {
    expect(p.OPERATIONS.map((o: any) => [o.ACTIVITY, o.OP_ACT])).toEqual([['0010', ''], ['0030', 'CREATE'], ['0020', 'DELETE']]);
  });
  it('edited component is CHANGE and removed component is DELETE', () => {
    expect(p.COMPONENTS.map((c: any) => [c.ITEMNO, c.COM_ACT])).toEqual([['0010', 'CHANGE'], ['0020', 'DELETE']]);
    expect(p.COMPONENTS[1].MATNR).toBe('M2');
  });
  it('unedited service is blank and removed service is DELETE', () => {
    expect(p.SERVICES.map((s: any) => [s.SERVICE_NO, s.SER_ACT])).toEqual([['S1', ''], ['S2', 'DELETE']]);
  });
  it('edited service is CHANGE', () => {
    const q = build([{ SRVPOS: 'S1', MENGE: '25', BRTWR: '100', WAERS: 'INR', NETWR: '1000' }, { SRVPOS: 'S2', MENGE: '1', BRTWR: '5', WAERS: 'INR', NETWR: '5' }]);
    expect(q.SERVICES.map((s: any) => s.SER_ACT)).toEqual(['CHANGE', '']);
  });
});
