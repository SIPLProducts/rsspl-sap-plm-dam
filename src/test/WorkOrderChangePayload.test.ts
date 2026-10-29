import { describe, it, expect } from 'vitest';
import { buildChangeWorkOrderPayload } from '@/lib/sapWorkOrderChange';

const template = JSON.stringify([{ number: '', text: '', mwrk_cent: '', nmbrper: 0, arbei: 0, anzzl: 0, dauno: 0, rueck: 0, ofmnw: 0, req_quan: 0, steus: '', gstrp: '', bdter: '0000-00-00', einheit: '' }]);
const sap = { AUFNR: '210000000295', KTEXT: 'TEIWE 123', VAPLZ: '3750OP', GSTRP: '2026-10-29',
  OPERATIONS: [{ ANZZL: 2, STEUS: 'PM01', DAUNO: 0, RUECK: 0, OFMNW: 0 }],
  COMPONENTS: [{ EINHEIT: 'NOS', MENGE: 1, BDTER: '0000-00-00' }] };

describe('Change Work Order payload', () => {
  it('matches the Postman shape: numbers stay numbers, operation values come from SAP rows', () => {
    const [row] = buildChangeWorkOrderPayload({ bodyTemplate: template, bodyRootKey: '' }, {
      ConfiguredPayload: { ...sap, steus: '', anzzl: '' }, SapResponse: sap,
      Operations: [{ NumberOfPersons: '2', WorkHours: '0' } as any], Components: [{ Quantity: '1' } as any],
    }) as any[];
    expect(row).toMatchObject({ number: '210000000295', text: 'TEIWE 123', mwrk_cent: '3750OP', nmbrper: 2, arbei: 0, anzzl: 2, req_quan: 1, steus: 'PM01', gstrp: '20261029', bdter: '0000-00-00', einheit: 'NOS' });
  });
});
