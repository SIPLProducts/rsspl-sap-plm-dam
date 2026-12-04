import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { buildChangeWorkOrderPayload } from '@/lib/sapWorkOrderChange';

const bodyTemplate = readFileSync('src/test/fixtures/changeWorkOrderServicesTemplate.json', 'utf8');
const config = { bodyTemplate, bodyRootKey: '' } as any;
const op = { OperationNumber: '0010', OperationText: 'A', ActivityType: '', WorkHours: 8, NumberOfPersons: 2, Unit: 'H' };
const services = JSON.stringify([{ SRVPOS: '5102626', MENGE: '10', BRTWR: '100', WAERS: 'INR', NETWR: '1000' }, { SRVPOS: '777', MENGE: '1', BRTWR: '5', WAERS: 'INR', NETWR: '5' }]);

describe('Change Work Order services and external processing', () => {
  const p: any = buildChangeWorkOrderPayload(config, {
    OrderNumber: '2100000000376',
    SapResponse: { AUFNR: '2100000000376', BUKRS: '3116', OPERATIONS: [{ ACTIVITY: '0010', DAUNO: 8 }], SERVICES: [{ ACTIVITY: '0010', SERVICE_NO: '5102626' }] },
    Operations: [op], Components: [],
    OperationExternals: [{ MATKL: 'S_PM_HIRE', EKGRP: '362', PREIS: '100', SERVICES: services }],
  } as any);
  it('flags services CHANGE when SAP has them, else CREATE', () => {
    expect(p.SERVICES.map((s: any) => [s.SERVICE_NO, s.SER_ACT])).toEqual([['5102626', 'CHANGE'], ['777', 'CREATE']]);
    expect(p.SERVICES[0]).toMatchObject({ ACTIVITY: '0010', QUANTITY: '10', GROSS_PRICE: '100', CURRENCY: 'INR', NET_VALUE: '1000' });
  });
  it('sends external processing values on operations and live header values', () => {
    expect(p.OPERATIONS[0]).toMatchObject({ MATKL: 'S_PM_HIRE', EKGRP: '362', PREIS: 100, DAUNO: 8, KONNR: '' });
    expect(p.BUKRS).toBe('3116');
  });
  it('never sends template sample values', () => {
    expect(p.REVNR).toBe('');
    expect(p.OPERATIONS[0].WAERS).toBe('');
  });
  it('omits SERVICES when the template has none', () => {
    const t = JSON.parse(bodyTemplate); delete t.SERVICES;
    const q: any = buildChangeWorkOrderPayload({ bodyTemplate: JSON.stringify(t), bodyRootKey: '' } as any, { OrderNumber: '1', Operations: [op], Components: [] } as any);
    expect(q.SERVICES).toBeUndefined();
  });
});
