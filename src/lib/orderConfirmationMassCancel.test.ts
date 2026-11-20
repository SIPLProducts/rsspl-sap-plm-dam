import { describe, it, expect } from 'vitest';
import { buildMassCancelPayload, parseMassCancelResponse, pickMassCancelConfig } from './orderConfirmationMassCancel';

describe('Mass Cancel', () => {
  it('builds the SAP payload from line confirmation numbers and counters', () => {
    const body = buildMassCancelPayload('{"ACTION":"MASS_CANCEL","ORDER":"","CONFIRMATIONS":[]}', '210000000315',
      [{ CONFIRMATION_NUMBER: 136140, CONFIRMATION_COUNTER: 9 }, { CONFIRMATION_NUMBER: '136141', CONFIRMATION_COUNTER: '8' }, { CONFIRMATION_NUMBER: '' }]);
    expect(body).toEqual({ ACTION: 'MASS_CANCEL', ORDER: '210000000315', CONFIRMATIONS: [{ RUECK: '136140', RMZHL: '9' }, { RUECK: '136141', RMZHL: '8' }] });
  });
  it('treats STATUS FALSE as failure with SAP message', () => {
    const r = parseMassCancelResponse([{ MSGTXT: 'Active confirmation 0000136140/00000009 not found for this order', STATUS: 'FALSE' }]);
    expect(r.ok).toBe(false);
    expect(r.messages[0]).toContain('not found');
  });
  it('succeeds only when all rows are TRUE', () => {
    expect(parseMassCancelResponse([{ STATUS: 'TRUE' }, { STATUS: 'TRUE' }]).ok).toBe(true);
    expect(parseMassCancelResponse([{ STATUS: 'TRUE' }, { STATUS: 'FALSE' }]).ok).toBe(false);
  });
  it('picks config by ACTION in template', () => {
    const cfgs: any[] = [{ status: 'Active', method: 'POST', bodyTemplate: '{"ACTION":"MASS_CREATE"}' }, { id: 'c', status: 'Active', method: 'POST', bodyTemplate: '{"ACTION":"MASS_CANCEL"}' }];
    expect(pickMassCancelConfig(cfgs)?.id).toBe('c');
  });
});
