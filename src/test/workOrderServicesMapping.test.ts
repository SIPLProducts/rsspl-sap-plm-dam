import { describe, it, expect } from 'vitest';
import { parseServices, servicesForOperation } from '@/components/work-orders/OperationExternalDialog';

const reply = { SERVICES: [{ SER_ACT: '', ACTIVITY: '0010', SRV_LINE: 10, SERVICE_NO: '5102626', SHORT_TEXT: 'Hiring of tractor with trolley', QUANTITY: 10.0, UOM: 'TAG', GROSS_PRICE: 100.0, CURRENCY: 'INR', NET_VALUE: 1000.0, MATL_GROUP: 'S_PM_HIRE', GL_ACCOUNT: '420000005' }] };

describe('Work Order Fetch services mapping', () => {
  it('maps top-level SERVICES onto operation 0010', () => {
    const rows = parseServices(undefined, {}, servicesForOperation(reply, '0010'));
    expect(rows[0]).toMatchObject({ LINE: '10', SRVPOS: '5102626', MENGE: '10', MEINS: 'TAG', NETWR: '1000', SAKTO: '420000005' });
  });
  it('gives other operations no services', () => {
    expect(servicesForOperation(reply, '0020')).toEqual([]);
  });
});
