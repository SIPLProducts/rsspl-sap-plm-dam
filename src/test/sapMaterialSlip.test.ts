import { describe, it, expect } from 'vitest';
import { MATERIAL_SLIP_CONFIGS, buildMaterialSlipPayload, parseMaterialSlipResponse, selectMaterialSlipConfig } from '@/lib/sapMaterialSlip';
import type { SapApiConfig } from '@/lib/sapConfig';

const cfgs = MATERIAL_SLIP_CONFIGS as unknown as SapApiConfig[];

describe('Material slip SAP API', () => {
  it('selects the card flagged for each slip and sends the right flags', () => {
    const issue = selectMaterialSlipConfig('issue', cfgs)!;
    const ret = selectMaterialSlipConfig('return', cfgs)!;
    expect(issue.name).toBe('Material Issue Slip Print Form');
    expect(buildMaterialSlipPayload(issue, 'issue', '76504')).toEqual({ RSNUM: '76504', P_ISSUE: 'X', P_RETURN: '' });
    expect(buildMaterialSlipPayload(ret, 'return', '123')).toEqual({ RSNUM: '123', P_ISSUE: '', P_RETURN: 'X' });
  });

  it('maps the return response and uses RETURNED_QTY', () => {
    const r = parseMaterialSlipResponse('return', '76504', JSON.stringify({
      STATUS: 'SUCCESS', MESSAGE: 'ok', RSNUM: '76504',
      HEADER: { WERKS: '3750', PLANT_NAME: 'Hyd', RSNUM: '76504', AUFNR: '210000000258', BWART: '262' },
      ITEMS: [{ SNO: 1, MATNR: '200003953', MAKTX: 'HexNut', MEINS: 'NOS', RETURNED_QTY: 2 }],
    }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.reservation.maintenanceOrder).toBe('210000000258');
      expect(r.reservation.items[0]).toMatchObject({ materialCode: '200003953', requiredQty: '2', movementType: '262' });
    }
  });

  it('never treats an empty or failed body as success', () => {
    expect(parseMaterialSlipResponse('issue', '1', '').ok).toBe(false);
    expect(parseMaterialSlipResponse('issue', '1', { STATUS: 'ERROR', MESSAGE: 'Reservation not found' }).ok).toBe(false);
  });
});
