import { describe, expect, it } from 'vitest';
import { buildCreateWorkOrderPayload, CREATE_WORK_ORDER_SAMPLE_PAYLOAD } from './sapWorkOrderCreate';

const config = { bodyTemplate: JSON.stringify(CREATE_WORK_ORDER_SAMPLE_PAYLOAD), bodyRootKey: '' } as any;

describe('Create Work Order payload', () => {
  const p = buildCreateWorkOrderPayload(config, {
    Operations: [{ OperationNumber: '10', OperationText: 'X', NumberOfPersons: 2, Unit: 'H', WorkHours: 8 }],
    Components: [{ ItemNumber: '10', ComponentNumber: '500000450', Quantity: 1 }],
    OperationExternals: [{ PREIS: '100', PEINH: '1', SERVICES: JSON.stringify([{ SRVPOS: '5102626', MENGE: '10', BRTWR: '100', WAERS: 'INR', NETWR: '1000' }, {}]) }],
  }) as any;
  it('marks operations and components as CREATE with 4-digit numbers', () => {
    expect(p.OPERATIONS[0]).toMatchObject({ OP_ACT: 'CREATE', ACTIVITY: '0010', PREIS: '100', PEINH: '1' });
    expect(p.COMPONENTS[0]).toMatchObject({ COM_ACT: 'CREATE', ITEMNO: '0010' });
  });
  it('sends only filled service lines linked to their operation', () => {
    expect(p.SERVICES).toEqual([{ SER_ACT: 'CREATE', ACTIVITY: '0010', SERVICE_NO: '5102626', QUANTITY: '10', GROSS_PRICE: '100', CURRENCY: 'INR', NET_VALUE: '1000' }]);
  });
  it('keeps new header keys from the template', () => {
    expect(p).toHaveProperty('REVNR');
    expect(p).toHaveProperty('VTEXT');
  });
});
