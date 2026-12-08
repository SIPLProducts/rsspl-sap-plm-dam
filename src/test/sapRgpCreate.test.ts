import { afterEach, describe, it, expect } from 'vitest';
import { buildRgpCreatePayload, getRgpCreateResult } from '@/lib/sapRgpCreate';
import { SAP_SESSION_KEY } from '@/lib/sapLogin';

const tpl = { bodyTemplate: JSON.stringify({ ACTION: 'CREATE', GP_TYPE: 'RGP', PLANT: '1083', EXTRA: 'x', ITEMS: [] }) };
const form = { plant: '1083', department: 'Electrical Department', order: '', po: '', purpose: 'Repair', address: 'Vendor', vehicle: 'TS09AB1234', returnDate: '2026-11-05', remarks: '' };

describe('RGP create', () => {
  it('maps form values, formats date and keeps only filled rows', () => {
    const p = buildRgpCreatePayload(tpl, form, [{ code: '', desc: 'Pump', uom: 'EA', qty: '2' }, { code: '', desc: '', uom: '', qty: '' }]);
    expect(p.RETURN_DATE).toBe('20261105');
    expect(p.ITEMS).toEqual([{ MAT_CODE: '', MAT_DESC: 'Pump', EQUIPMENT_NO: '', MATERIAL_TYPE: '', UOM: 'EA', QTY: 2 }]);
    expect((p as Record<string, unknown>).EXTRA).toBe('');
    expect(p.ACTION).toBe('CREATE');
  });
  it('requires an affirmative SAP result', () => {
    expect(getRgpCreateResult('').success).toBe(false);
    expect(getRgpCreateResult([{ MSGTXT: 'Error', MSG_TYPE: 'E' }]).success).toBe(false);
    const ok = getRgpCreateResult([{ MSGTXT: 'RL 1000000004 created', STATUS: 'TRUE' }]);
    expect(ok.success).toBe(true);
    expect(ok.rlNo).toBe('1000000004');
  });
});

describe('RL Create WEB_USER', () => {
  afterEach(() => localStorage.removeItem(SAP_SESSION_KEY));

  it.each(['RGP', 'NRGP'] as const)('sends the logged-in web user for %s even with an older template', (gpType) => {
    localStorage.setItem(SAP_SESSION_KEY, JSON.stringify({ user: '2000' }));
    const payload = buildRgpCreatePayload(tpl, form, [], gpType);
    expect(payload.WEB_USER).toBe('2000');
    expect(payload.GP_TYPE).toBe(gpType);
  });

  it('overrides the saved sample with the current session user', () => {
    localStorage.setItem(SAP_SESSION_KEY, JSON.stringify({ user: '2001' }));
    const payload = buildRgpCreatePayload({ bodyTemplate: '{"ACTION":"CREATE","WEB_USER":"2000"}' }, form, []);
    expect(payload.WEB_USER).toBe('2001');
  });

  it('uses the configured WEB_USER when no SAP session exists', () => {
    localStorage.removeItem(SAP_SESSION_KEY);
    expect(buildRgpCreatePayload({ bodyTemplate: '{"ACTION":"CREATE","WEB_USER":"2000"}' }, form, []).WEB_USER).toBe('2000');
  });

  it('accepts the supplied PENDING response and preserves its exact SAP message', () => {
    expect(getRgpCreateResult({ RL_NO: '1000000022', GP_TYPE: 'RGP', STATUS: 'PENDING', MESSAGES: [{ FIELD: 'RL_NO', TYPE: 'S', MESSAGE: 'Requisition letter 1000000022 was created and sent for HOD approval' }] }))
      .toEqual({ success: true, rlNo: '1000000022', message: 'Requisition letter 1000000022 was created and sent for HOD approval' });
  });
});

import { getRgpCreateResult as liveResult } from '@/lib/sapRgpCreate';
describe('RGP create nested MESSAGES reply', () => {
  it('treats nested TYPE S message with RL_NO as success', () => {
    const body = '{"RL_NO":"1000000005","GP_TYPE":"RGP","STATUS":"P","MESSAGES":[{"FIELD":"RL_NO","TYPE":"S","MESSAGE":"Requisition Letter 1000000005 created and sent for HOD approval"}]}';
    expect(liveResult(body)).toEqual({ success: true, message: 'Requisition Letter 1000000005 created and sent for HOD approval', rlNo: '1000000005' });
  });
  it('treats nested TYPE E message as failure', () => {
    expect(liveResult({ STATUS: 'P', MESSAGES: [{ TYPE: 'E', MESSAGE: 'Plant missing' }] }).success).toBe(false);
  });
});
