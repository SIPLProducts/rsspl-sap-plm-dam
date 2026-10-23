import { describe, it, expect } from 'vitest';
import { buildRgpChangePayload, findRgpRecord, getRgpChangeResult } from '@/lib/sapRgpChange';

const display = [{
  RL_NO: '1000000003', GP_TYPE: 'RGP', PLANT: '1083', PLANT_NAME: 'Plant', DEPARTMENT: 'Electrical', PASS_DATE: '2026-09-01',
  PURPOSE: 'Test', SEND_ADDRESS: 'To Address', VEHICLE_NO: 'TS09AB1234', RETURN_DATE: '2026-09-01', STATUS: 'PENDING_HOD', EDITABLE: false,
  ITEMS: [{ ITEM_NO: 2, MAT_DESC: 'Mat2', UOM: 'NOS', QTY: 2.0 }, { ITEM_NO: 1, MAT_DESC: 'Mat1', UOM: 'EA', QTY: 2.0 }],
}];

describe('RGP change', () => {
  it('finds a record by its exact RL number only', () => {
    const r = findRgpRecord(display, '1000000003')!;
    expect(r.rows.map(x => x.desc)).toEqual(['Mat1', 'Mat2']);
    expect(r.editable).toBe(false);
    expect(findRgpRecord(display, '1000000004')).toBeNull();
  });
  it('keeps plant and department from the saved record', () => {
    const rec = findRgpRecord(display, '1000000003')!;
    const p = buildRgpChangePayload({ bodyTemplate: '' }, rec,
      { order: '', po: '', purpose: 'New', address: 'A', vehicle: 'V', returnDate: '2026-10-05', remarks: '' },
      [{ code: '', desc: 'Mat1', uom: 'EA', qty: '4' }]);
    expect(p.PLANT).toBe('1083');
    expect(p.DEPARTMENT).toBe('Electrical');
    expect(p.RL_NO).toBe('1000000003');
    expect(p.RETURN_DATE).toBe('20261005');
    expect(p.ITEMS).toEqual([{ MAT_CODE: '', MAT_DESC: 'Mat1', UOM: 'EA', QTY: 4 }]);
  });
  it('requires an affirmative SAP message', () => {
    expect(getRgpChangeResult('').success).toBe(false);
    expect(getRgpChangeResult({ STATUS: 'ERROR', MESSAGES: [{ TYPE: 'E', MESSAGE: 'pending HOD approval' }] }).success).toBe(false);
    expect(getRgpChangeResult({ STATUS: 'P', MESSAGES: [{ TYPE: 'S', MESSAGE: 'changed' }] })).toEqual({ success: true, message: 'changed' });
  });
});

import { rgpApprovalState as _ras, normalizeRgpRecord as _nr } from '@/lib/sapRgpChange';
describe('RGP requester/HOD details', () => {
  it('reads HOD fields and approval state', () => {
    const r = _nr({ RL_NO: '1000000003', REQ_NAME: 'RAVI', REQ_DATE: '20261020', HOD_NAME: 'HOD1', HOD_DATE: '20261021', HOD_REMARKS: 'Fault', STATUS: 'APPROVED' });
    expect([r.reqName, r.reqDate, r.hodName, r.hodDate, r.hodRemarks]).toEqual(['RAVI', '2026-10-20', 'HOD1', '2026-10-21', 'Fault']);
    expect(_ras('A')).toBe('approved');
    expect(_ras('REJECTED')).toBe('rejected');
    expect(_ras('PENDING_HOD')).toBe('pending');
  });
});
