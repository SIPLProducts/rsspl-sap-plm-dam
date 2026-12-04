import { describe, it, expect } from 'vitest';
import { buildOrderTypeActivityPayload, parseOrderTypeActivities, selectOrderTypeActivityConfig } from './sapWorkOrderOrderTypeActivity';
describe('Order Type → Maintenance Activity', () => {
  it('sends WORD_TYPE', () => expect(buildOrderTypeActivityPayload(' ZM06 ')).toEqual({ WORD_TYPE: 'ZM06' }));
  it('reads MAINT_ACT from object and list', () => {
    expect(parseOrderTypeActivities('{"MAINT_ACT":"003"}')).toEqual(['003']);
    expect(parseOrderTypeActivities([{ MAINT_ACT: '003' }, { MAINT_ACT: '004' }])).toEqual(['003', '004']);
  });
  it('empty reply gives no values', () => expect(parseOrderTypeActivities('')).toEqual([]));
  it('picks the GET config with a WORD_TYPE template, not the detail lookup', () => {
    const cfgs = [
      { name: 'Work Order Ftech', status: 'Active', method: 'GET', endpointPath: '/dam/workorder/order', bodyTemplate: '{"order":""}' },
      { name: 'Order Type Fetch', status: 'Active', method: 'GET', endpointPath: '/dam/workorder/order?sap-client=300', bodyTemplate: '{"WORD_TYPE":"ZM06"}' },
    ] as any;
    expect(selectOrderTypeActivityConfig(cfgs)?.name).toBe('Order Type Fetch');
  });
});
