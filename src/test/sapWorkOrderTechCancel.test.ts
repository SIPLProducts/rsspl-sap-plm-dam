import { describe, it, expect } from 'vitest';
import { selectWorkOrderTechCancelConfig, buildWorkOrderTechCancelPayload, getSapWorkOrderTechCancelBusinessResult } from '@/lib/sapWorkOrderTechCancel';

const cfg = (body: string, extra = {}) => ({ id: 'x', name: 'n', status: 'Active', method: 'PUT', endpointPath: '/dam/workorder/order?sap-client=300', bodyTemplate: body, system: '', ...extra }) as any;

describe('Work Order TECO Cancellation', () => {
  it('selects only the TECHCANCEL PUT config', () => {
    const tc = cfg('{"TECHCANCEL":{"AUFNR":"210000000015"}}');
    expect(selectWorkOrderTechCancelConfig([cfg('{"CHANGE":{}}'), cfg('{"TECHCOMPLETED":{"AUFNR":""}}'), tc], '')).toBe(tc);
  });
  it('sends the selected order in TECHCANCEL.AUFNR', () => {
    expect(buildWorkOrderTechCancelPayload(cfg('{"TECHCANCEL":{"AUFNR":"210000000015"}}'), '210000000345')).toEqual({ TECHCANCEL: { AUFNR: '210000000345' } });
  });
  it('treats STATUS FALSE as failure with SAP message', () => {
    const r = getSapWorkOrderTechCancelBusinessResult([{ MSGTXT: 'Order number 210000000345 is not technically completed', NUMBER: '002', STATUS: 'FALSE', STATUS1: '' }]);
    expect(r.success).toBe(false);
    expect(r.message).toBe('Order number 210000000345 is not technically completed');
  });
  it('treats STATUS TRUE as success', () => {
    expect(getSapWorkOrderTechCancelBusinessResult([{ MSGTXT: 'TECO cancelled', NUMBER: '', STATUS: 'TRUE' }]).success).toBe(true);
  });
});
