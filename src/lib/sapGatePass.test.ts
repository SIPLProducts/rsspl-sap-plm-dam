import { describe, it, expect } from 'vitest';
import { buildGatePassBody, parseGatePassReply } from '@/lib/sapGatePass';
import { findGatePassConfig } from '@/lib/gatePass';
import type { SapApiConfig } from '@/lib/sapConfig';

const reply = (h: Record<string, unknown>, success = 'true') => ({ success, message: 'ok', header: { rINo: '1000000002', gpNo: '4000000002', gplevel: '01', ...h },
  items: [{ rlno: '1', itemNo: 1, matDesc: 'Mat1', uom: 'EA', qty: 2.0, remarks: '' }], approvals: [{ relLevel: 1, relCode: 'S001', relDesc: 'STORE INCHARGE', approver: 'U1' }] });

describe('gate pass SAP', () => {
  it('builds each action body', () => {
    expect(buildGatePassBody('FETCH_GP', '2000', '4000000008')).toEqual({ ACTION: 'FETCH_GP', USERID: '2000', GP_NO: '4000000008' });
    expect(buildGatePassBody('FETCH_RL', 'U', '1000000002')).toEqual({ ACTION: 'FETCH_RL', USERID: 'U', RL_NO: '1000000002' });
    expect(buildGatePassBody('APPROVE_GP', 'U', '4000000002')).toEqual({ ACTION: 'APPROVE_GP', USERID: 'U', GP_NO: '4000000002' });
    expect(buildGatePassBody('UPDATE_GP_REMARKS', 'U', '4', [{ itemNo: '1', remarks: 'x' }])).toEqual({ ACTION: 'UPDATE_GP_REMARKS', USERID: 'U', GP_NO: '4', ITEMS: [{ ITEM_NO: '1', REMARKS: 'x' }] });
  });
  it('sends REMARKS only on reject/revoke', () => {
    expect(buildGatePassBody('REJECT_GP', 'U', '4', undefined, 'bad')).toEqual({ ACTION: 'REJECT_GP', USERID: 'U', GP_NO: '4', REMARKS: 'bad' });
    expect(buildGatePassBody('APPROVE_GP', 'U', '4', undefined, 'x')).toEqual({ ACTION: 'APPROVE_GP', USERID: 'U', GP_NO: '4' });
  });
  it('stage gating', async () => {
    const { emptyHistory, canActOnStage, canRevokeStage } = await import('@/lib/gatePass');
    const h = emptyHistory();
    expect(canActOnStage(h, 'plant-head')).toBe(false);
    expect(canActOnStage(h, 'store-incharge')).toBe(true);
    h['store-incharge'].decision = 'approved';
    expect(canActOnStage(h, 'store-incharge')).toBe(false);
    expect(canRevokeStage(h, 'store-incharge')).toBe(true);
    h['plant-scm-head'].decision = 'approved';
    expect(canRevokeStage(h, 'store-incharge')).toBe(false);
  });
  it('allows revoking a rejected stage', async () => {
    const { emptyHistory, canRevokeStage } = await import('@/lib/gatePass');
    const h = emptyHistory();
    h['store-incharge'].decision = 'rejected';
    expect(canRevokeStage(h, 'store-incharge')).toBe(true);
  });
  it('parses aliases and succeeds only on success=true', () => {
    const r = parseGatePassReply(reply({ gpType: 'RGP' }), 'RGP');
    expect(r.ok && r.header.rlNo).toBe('1000000002');
    expect(r.ok && r.header.gpLevel).toBe('01');
    expect(r.ok && r.items[0].qty).toBe('2');
    expect(parseGatePassReply(reply({ gpType: 'RGP' }, 'false'), 'RGP').ok).toBe(false);
  });
  it('rejects the other pass type', () => {
    expect(parseGatePassReply(reply({ gptype: 'NRGP' }), 'RGP').ok).toBe(false);
  });
  for (const kind of ['RGP', 'NRGP'] as const) {
    for (const key of ['preparedBy', 'Preparedby', 'PREPARED_BY']) {
      it(`maps ${kind} ${key} independently of requester ID`, () => {
        const result = parseGatePassReply(reply({ gpType: kind, reqName: '2000', [key]: 'Engineer/Officer' }), kind);
        expect(result.ok && result.header.preparedBy).toBe('Engineer/Officer');
        expect(result.ok && result.header.reqName).toBe('2000');
      });
    }
    it(`does not substitute ${kind} requester ID for missing Prepared By`, () => {
      const result = parseGatePassReply(reply({ gpType: kind, reqName: '2000' }), kind);
      expect(result.ok && result.header.preparedBy).toBe('');
    });
    it(`retains ${kind} Equipment No. and Material Type for Display`, () => {
      const result = parseGatePassReply({ ...reply({ gpType: kind }), items: [
        { itemNo: '1', matCode: 'M1', matDesc: 'Motor', uom: 'EA', qty: '2', equipmentNo: '10000136', materialType: 'DEFECTIVE' },
        { itemNo: '2', EQUIPMENT_NO: '10000137', MATERIAL_TYPE: 'REPAIRED' },
      ] }, kind);
      expect(result.ok).toBe(true);
      if (!result.ok) throw new Error(result.message);
      expect(result.items[0]).toMatchObject({ code: 'M1', desc: 'Motor', uom: 'EA', qty: '2', equipmentNo: '10000136', materialType: 'DEFECTIVE' });
      expect(result.items[1]).toMatchObject({ equipmentNo: '10000137', materialType: 'REPAIRED' });
    });
  }
  for (const kind of ['RGP', 'NRGP'] as const) {
    for (const fields of [
      { sendAddress: 'Hyderabad', returnDate: '2026-12-17' },
      { SEND_ADDRESS: 'Hyderabad', RETURN_DATE: '20261217' },
      { SEND_ADR: 'Hyderabad', RET_DATE: '2026-12-17T00:00:00' },
      { TO_ADDRESS: 'Hyderabad', returnDate: '2026-12-17' },
    ]) {
      it(`maps ${kind} address/date keys ${Object.keys(fields).join(',')}`, () => {
        const result = parseGatePassReply(reply({ gpType: kind, ...fields }), kind);
        expect(result.ok && result.header.address).toBe('Hyderabad');
        expect(result.ok && result.header.returnDate).toBe('2026-12-17');
      });
    }
  }
  for (const returnDate of ['00000000', '0000-00-00', '0000-00-00T00:00:00', '']) {
    it(`treats SAP empty date ${returnDate} as blank`, () => {
      const result = parseGatePassReply(reply({ gpType: 'RGP', returnDate }), 'RGP');
      expect(result.ok && result.header.returnDate).toBe('');
    });
  }
  it('falls back only to the same type report connection', () => {
    const rep = { name: 'Gate Pass NRGP Report', status: 'Active', endpointPath: '/x', method: 'PUT' } as SapApiConfig;
    expect(findGatePassConfig('RGP', 'Approve', [rep])).toBeNull();
    expect(findGatePassConfig('NRGP', 'Approve', [rep])?.method).toBe('POST');
  });
});
