import { describe, it, expect } from 'vitest';
import { buildRgpCreatePayload } from '@/lib/sapRgpCreate';
import { buildRgpChangePayload, findRlChangeConfig, normalizeRgpRecord } from '@/lib/sapRgpChange';
import { REQUISITION_LETTER_CONFIGS } from '@/lib/sapRequisitionLetterConfigs';

const f = { plant: '3750', department: 'Electrical Department', order: '', po: '', purpose: 'P', address: 'Main Gate', vehicle: 'TS09AB1234', returnDate: '2026-12-15', remarks: '' };
const row = { code: '100000104', desc: '', uom: 'NOS', qty: '10', equipmentNo: '100000004', materialType: 'DEFECTIVE' };

describe('RL Create/Change items', () => {
  it('Create sends EQUIPMENT_NO and MATERIAL_TYPE per item', () => {
    const p = buildRgpCreatePayload({ bodyTemplate: '{"ACTION":"CREATE"}' }, f, [row]) as any;
    expect(p.ITEMS[0]).toEqual({ MAT_CODE: '100000104', MAT_DESC: '', EQUIPMENT_NO: '100000004', MATERIAL_TYPE: 'DEFECTIVE', UOM: 'NOS', QTY: 10 });
    expect(p.RETURN_DATE).toBe('20261215');
  });
  it('Change uses the POST RL Change config and sends item fields', () => {
    const cfgs = REQUISITION_LETTER_CONFIGS.map(c => ({ ...c, baseUrl: 'x' })) as any;
    expect(findRlChangeConfig(cfgs)?.name).toBe('RL Change');
    const rec = normalizeRgpRecord({ RL_NO: '1000000017', GP_TYPE: 'RGP', PLANT: '3750', DEPARTMENT: 'Electrical Department' });
    const p = buildRgpChangePayload({ bodyTemplate: '{}' }, rec, f, [row]) as any;
    expect(p.RL_NO).toBe('1000000017');
    expect(p.ACTION).toBeUndefined();
    expect(p.ITEMS[0].EQUIPMENT_NO).toBe('100000004');
    expect(p.ITEMS[0].MATERIAL_TYPE).toBe('DEFECTIVE');
  });
});
