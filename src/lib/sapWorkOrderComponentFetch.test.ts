import { describe, it, expect } from 'vitest';
import { buildComponentFetchPayload, parseComponentFetchResponse, selectComponentFetchConfig } from './sapWorkOrderComponentFetch';

const config: any = { status: 'Active', method: 'POST', endpointPath: '/dam/workorder/order?sap-client=300', bodyTemplate: '{"ACTION":"COMPONENT_FETCH","MATNR":"1","item_cat":"","ACTIVITY":"0010","ITEMNO":"0010"}', fields: [] };

describe('Work Order component fetch', () => {
  it('sends the supplied seven-key contract using current component values', () => {
    const row = { MATNR: '300007129', ITEM_CAT: '', MENGE: '10', PLANT: '3704', ACTIVITY: '0010', ITEMNO: '0010' };
    const template = { ...row, ACTION: 'COMPONENT_FETCH', MATNR: 'old', MENGE: '2' };
    expect(buildComponentFetchPayload({ ...config, bodyTemplate: JSON.stringify(template) }, row))
      .toEqual({ ACTION: 'COMPONENT_FETCH', ...row });
  });
  it('overlays mixed-case quantity without duplicating keys or changing extra template values', () => {
    const cfg = { ...config, bodyTemplate: JSON.stringify({ ACTION: 'COMPONENT_FETCH', matnr: 'old', menge: '2', item_cat: 'L', activity: '', itemno: '', plant: 'old', EXTRA: 'keep' }) };
    expect(buildComponentFetchPayload(cfg, { MATNR: '300007129', MENGE: '0', ITEM_CAT: '', ACTIVITY: '0020', ITEMNO: '0030', PLANT: '3704' }))
      .toEqual({ ACTION: 'COMPONENT_FETCH', matnr: '300007129', menge: '0', item_cat: '', activity: '0020', itemno: '0030', plant: '3704', EXTRA: 'keep' });
  });
  it('sends an explicit blank quantity instead of a template sample', () => {
    expect(buildComponentFetchPayload({ ...config, bodyTemplate: '{"ACTION":"COMPONENT_FETCH","MENGE":"2"}' }, { MATNR: '300007129', MENGE: '' }).MENGE).toBe('');
  });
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
