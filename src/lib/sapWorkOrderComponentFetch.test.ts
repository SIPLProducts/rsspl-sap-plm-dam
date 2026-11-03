import { describe, it, expect } from 'vitest';
import { buildComponentFetchPayload, parseComponentFetchResponse, selectComponentFetchConfig } from './sapWorkOrderComponentFetch';

const config: any = { status: 'Active', method: 'POST', endpointPath: '/dam/workorder/order?sap-client=300', bodyTemplate: '{"ACTION":"COMPONENT_FETCH","MATNR":"1","item_cat":"","ACTIVITY":"0010","ITEMNO":"0010"}', fields: [] };

describe('Work Order component fetch', () => {
  it('selects only the COMPONENT_FETCH config', () => {
    expect(selectComponentFetchConfig([{ ...config, bodyTemplate: '{"release":{"aufnr":"1"}}' }, config], '')).toBe(config);
  });
  it('builds the body from row values', () => {
    expect(buildComponentFetchPayload(config, { MATNR: '500000450', ITEMNO: '0020', ACTIVITY: '0030', ITEM_CAT: '' }))
      .toMatchObject({ ACTION: 'COMPONENT_FETCH', MATNR: '500000450', item_cat: '', ACTIVITY: '0030', ITEMNO: '0020' });
  });
  it('maps the sample SAP reply', () => {
    const r = parseComponentFetchResponse(JSON.stringify({ status: 'TRUE', message: 'ok', matnr: '500000450', matxt: 'Cuplock Verticle 2.5Mtr Cuplock Std 40NB', item_cat: 'L', werks: '3750', einheit: 'NOS', storage_locations: 'GNST' }));
    expect(r.values).toEqual({ MATXT: 'Cuplock Verticle 2.5Mtr Cuplock Std 40NB', EINHEIT: 'NOS', ITEM_CAT: 'L', WERKS: '3750', LGORT: 'GNST' });
  });
  it('returns no values when SAP status is not TRUE', () => {
    const r = parseComponentFetchResponse({ status: 200, body: '{"status":"FALSE","message":"Material not found"}' });
    expect(r).toEqual({ success: false, message: 'Material not found', values: {} });
  });
});
