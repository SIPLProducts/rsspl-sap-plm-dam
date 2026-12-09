import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { buildChangeWorkOrderPayload } from '@/lib/sapWorkOrderChange';
import { parseServiceFetchResponse } from '@/lib/sapWorkOrderServiceFetch';

const config = { bodyTemplate: readFileSync('src/test/fixtures/changeWorkOrderServicesTemplate.json', 'utf8'), bodyRootKey: '' } as any;
const op = { OperationNumber: '0010', OperationText: 'A', ActivityType: '', WorkHours: 8, NumberOfPersons: 2, Unit: 'H' };
const build = (sakto: string) => buildChangeWorkOrderPayload(config, {
  OrderNumber: '1',
  SapResponse: { AUFNR: '1', OPERATIONS: [{ ACTIVITY: '0010' }], SERVICES: [{ ACTIVITY: '0010', SERVICE_NO: '5102626', QUANTITY: '10', GROSS_PRICE: '100', CURRENCY: 'INR', NET_VALUE: '1000', GL_ACCOUNT: '400000' }] },
  Operations: [op], Components: [],
  OperationExternals: [{ SERVICES: JSON.stringify([{ SRVPOS: '5102626', MENGE: '10', BRTWR: '100', WAERS: 'INR', NETWR: '1000', SAKTO: sakto }]) }],
} as any) as any;

describe('Services G/L Account', () => {
  it('Change sends the typed G/L Account as GL_ACCOUNT and flags a G/L-only edit as CHANGE', () => {
    const p = build('410000');
    expect(p.SERVICES[0].GL_ACCOUNT).toBe('410000');
    expect(p.SERVICES[0].SER_ACT).toBe('CHANGE');
  });
  it('Change leaves an unchanged G/L Account line blank', () => {
    expect(build('400000').SERVICES[0].SER_ACT).toBe('');
  });
  it('Service lookup fills Cost Element from GL_ACCOUNT', () => {
    expect(parseServiceFetchResponse([{ SERVICE_NUMBER: '1', GL_ACCOUNT: '400000' }]).values.SAKTO).toBe('400000');
  });
});
