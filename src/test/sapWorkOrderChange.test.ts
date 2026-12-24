import { describe, expect, it, vi } from 'vitest';
import { buildChangeWorkOrderPayload, callChangeWorkOrder, getSapWorkOrderBusinessResult } from '@/lib/sapWorkOrderChange';

const keys = [
  'number', 'text', 'plngrp', 'mwrk_cent', 'plant', 'priok', 'equipmet', 'funct_loc', 'ilart',
  'gstrp', 'gltrp', 'kostl', 'bukrs', 'wek_centr', 'oprttext', 'nmbrper', 'unit_work', 'arbei',
  'arbeh', 'anzzl', 'indet', 'dauno', 'daune', 'larnt', 'steus', 'activity', 'op_werks',
  'vsttxt', 'rueck', 'ofmnw', 'itemno', 'material', 'req_quan', 'str_loc', 'comp_werks',
  'item_cat', 'matxt', 'einheit', 'producttype', 'bdter', 'audisp',
];

const templateRow = Object.fromEntries(keys.map(key => [key, '']));
const config = {
  id: 'change', name: 'Change Work Order', baseUrl: 'http://sap.example', endpointPath: '/dam/workorder/order?sap-client=300',
  method: 'PUT', authType: 'Basic Auth', username: 'user', password: 'pass', connectionMode: '', connectionModeUrl: '',
  connectionModePassword: '', sapClient: '300', timeout: '30000', status: 'Active' as const,
  bodyTemplate: JSON.stringify([templateRow]), bodyRootKey: '',
};

describe('Change Work Order SAP contract', () => {
  it('preserves the complete configured flat-array shape and overlays edited screen data', () => {
    const payload = buildChangeWorkOrderPayload(config, {
      OrderNumber: '210000000010', Description: 'Changed order', PlannerGroup: 'OPR', WorkCenter: '3750EL',
      PlanningPlant: '3750', Priority: '1', Equipment: '100000011', FunctionalLocation: '',
      MaintenanceActivityType: '001', StartDate: '2026-09-28', EndDate: '2026-09-29',
      ConfiguredPayload: { KOSTL: '3750301100', BUKRS: '3116' },
      SapResponse: {
        OPERATIONS: [{ WERKS: '3750', STEUS: 'PM01', DAUNO: '0', OFMNW: '0' }],
        COMPONENTS: [{ ITEM_CAT: 'L', EINHEIT: 'NOS' }],
      },
      Operations: [{ OperationNumber: '0010', OperationText: 'Replace bearing', ActivityType: '', WorkHours: 16, NumberOfPersons: 2, Unit: 'H' }],
      Components: [{ ItemNumber: '', ComponentNumber: '500000450', Description: '', Quantity: 1, Unit: 'NOS', ProductType: '', StorageLocation: '' }],
    }) as Record<string, unknown>[];

    expect(payload).toHaveLength(1);
    expect(keys).toHaveLength(41);
    expect(Object.keys(payload[0])).toEqual([...keys, 'ZUSER_ID']);
    expect(payload[0]).toMatchObject({
      number: '210000000010', text: 'Changed order', plngrp: 'OPR', mwrk_cent: '3750EL', plant: '3750',
      gstrp: '20260928', gltrp: '20260929', kostl: '3750301100', bukrs: '3116',
      oprttext: 'Replace bearing', nmbrper: 2, arbei: 16, activity: '0010', material: '500000450',
      req_quan: 1, item_cat: 'L', einheit: 'NOS', steus: 'PM01', op_werks: '3750',
    });
  });

  it('follows a configured object/root shape instead of forcing an array or CHANGE wrapper', () => {
    const rooted = { ...config, bodyTemplate: JSON.stringify({ update: templateRow }), bodyRootKey: 'update' };
    expect(buildChangeWorkOrderPayload(rooted, { OrderNumber: '42' })).toMatchObject({ update: { number: '42' } });
  });

  it('interprets dynamic SAP response rows', () => {
    expect(getSapWorkOrderBusinessResult([{ MSGTXT: 'Order 210000000010 updated successfully', NUMBER: '200', STATUS: 'TRUE' }])).toMatchObject({
      message: 'Order 210000000010 updated successfully', number: '200', status: 'TRUE', success: true, failed: false,
    });
    expect(getSapWorkOrderBusinessResult([{ MSGTXT: 'Invalid plant', NUMBER: '400', STATUS: 'FALSE' }])).toMatchObject({ success: false, failed: true });
    expect(getSapWorkOrderBusinessResult({ error: 'SAP target host is not allowed by this middleware' })).toMatchObject({
      message: 'SAP target host is not allowed by this middleware', success: false, failed: true,
    });
  });

  it('always sends the configured change request as PUT', async () => {
    localStorage.setItem('sap_session', JSON.stringify({ user: 'CURRENT_USER' }));
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => new Response(JSON.stringify(init?.body ? {
      status: 200, headers: {}, body: JSON.stringify([{ MSGTXT: 'Updated', NUMBER: '200', STATUS: 'TRUE' }]),
    } : { gateway: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    await callChangeWorkOrder({ ...config, method: 'POST' }, [{ ...templateRow, number: '42' }]);
    const proxyEnvelope = JSON.parse(String(fetchMock.mock.calls.find(call => call[1]?.body)?.[1]?.body));
    expect(proxyEnvelope.url).toBe('http://sap.example/dam/workorder/order?sap-client=300');
    expect(proxyEnvelope.method).toBe('PUT');
    expect(proxyEnvelope.headers).toMatchObject({
      'Content-Type': 'application/json', Accept: 'application/json', Authorization: 'Basic dXNlcjpwYXNz',
    });
    expect(proxyEnvelope.body).toHaveLength(1);
    expect(Object.keys(proxyEnvelope.body[0])).toEqual([...keys, 'ZUSER_ID']);
    expect(proxyEnvelope.body[0].ZUSER_ID).toBe('CURRENT_USER');
    expect(proxyEnvelope.body[0].number).toBe('42');
    fetchMock.mockRestore();
    localStorage.removeItem('sap_session');
  });
});