import { describe, expect, it } from 'vitest';
import { buildServiceFetchPayload, parseServiceFetchResponse, selectServiceFetchConfig } from './sapWorkOrderServiceFetch';
import type { SapApiConfig } from './sapConfig';

const cfg = (body: object, extra: Partial<SapApiConfig> = {}) => ({ id: '1', name: 'x', method: 'POST', status: 'Active', bodyTemplate: JSON.stringify(body), ...extra }) as unknown as SapApiConfig;
const template = { action: 'SERVICE_FETCH', activity: '', service_number: '', quantity: '' };

describe('service fetch', () => {
  it('selects by SERVICE_FETCH action, not component fetch', () => {
    const svc = cfg(template, { id: '2' });
    expect(selectServiceFetchConfig([cfg({ ACTION: 'COMPONENT_FETCH' }), svc], '')).toBe(svc);
  });
  it('builds payload keeping template casing', () => {
    const body = buildServiceFetchPayload(cfg(template), { SERVICE_NUMBER: ' 5003322 ', ACTIVITY: '0010', QUANTITY: '5' });
    expect(body).toEqual({ action: 'SERVICE_FETCH', activity: '0010', service_number: '5003322', quantity: '5' });
  });
  it('maps the sample reply', () => {
    const reply = { ACTION: 'SERVICE_FETCH', SERVICE_NUMBER: '5003322', SERVICE_SHORT_TEXT: 'L/C Dressing Work for pcc laying', QUANTITY: '5', UNIT: 'M2', GROSS_PRICE: '', CURRENCY: '', NET_VALUE: '', TAX_TARIFF_CODE: '995454', COST_ELEMENT: '' };
    const r = parseServiceFetchResponse({ status: 200, body: JSON.stringify(reply) });
    expect(r.success).toBe(true);
    expect(r.values).toEqual({ KTEXT1: 'L/C Dressing Work for pcc laying', MENGE: '5', MEINS: 'M2', TAXTARIFFCODE: '995454' });
  });
  it('reports SAP errors without values', () => {
    const r = parseServiceFetchResponse({ STATUS: 'FALSE', MESSAGE: 'Service not found' });
    expect(r).toEqual({ success: false, message: 'Service not found', values: {} });
  });
});
