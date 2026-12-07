import { describe, it, expect } from 'vitest';
import { buildMassCreatePayload, parseMassCreateResponse, pickMassCreateConfig } from './orderConfirmationMassCreate';

const tpl = JSON.stringify({ ACTION: 'MASS_CREATE', ORDER: '1', CONFIRMATIONS: [{ OPERATION: '0010', SUB_OPERATION: '', PLANT: '3764', CONFIRMATION_INPUT: { CONFIRMATION_NUMBER: '', CONFIRMATION_COUNTER: '', ACTUAL_WORK: '2.000', UNIT: 'HR', FINAL_CONFIRMATION: 'X', WORK_START_DATE: '20261115', WORK_START_TIME: '132956', CONFIRMATION_TEXT: 'x' } }] });

describe('Mass Create', () => {
  it('builds one entry per edited line in SAP format', () => {
    const p: any = buildMassCreatePayload(tpl, '210000000315', [
      { OPERATION: '0010', PLANT: '3750', CONFIRMATION_NUMBER: 136140, ACTUAL_WORK: '5', UNIT: 'H', FINAL_CONFIRMATION: '', WORK_START_DATE: '2026-11-18', WORK_START_TIME: '17:35:23', CONFIRMATION_TEXT: 'done' },
      { OPERATION: '0020', PLANT: '3750' },
    ]);
    expect(p.ACTION).toBe('MASS_CREATE');
    expect(p.ORDER).toBe('210000000315');
    expect(p.CONFIRMATIONS).toHaveLength(2);
    expect(p.CONFIRMATIONS[0]).toEqual({ OPERATION: '0010', SUB_OPERATION: '', PLANT: '3750', CONFIRMATION_INPUT: { CONFIRMATION_NUMBER: '', CONFIRMATION_COUNTER: '', ACTUAL_WORK: '5', UNIT: 'H', FINAL_CONFIRMATION: '', WORK_START_DATE: '20261118', WORK_START_TIME: '173523', CONFIRMATION_TEXT: 'done' } });
  });
  it('requires STATUS TRUE', () => {
    expect(parseMassCreateResponse([{ MSGTXT: 'Confirmation 0000136140/00000016 created successfully', STATUS: 'TRUE' }]).ok).toBe(true);
    expect(parseMassCreateResponse([{ MSGTXT: 'ORDER and OPERATION are mandatory', STATUS: 'FALSE' }]).ok).toBe(false);
    expect(parseMassCreateResponse('[]').ok).toBe(false);
  });
  it('picks config by ACTION', () => {
    expect(pickMassCreateConfig([{ status: 'Active', method: 'POST', bodyTemplate: tpl } as any])).toBeTruthy();
    expect(pickMassCreateConfig([{ status: 'Active', method: 'POST', bodyTemplate: '{"ACTION":"FETCH"}' } as any])).toBeUndefined();
  });
});

describe('selected lines only', () => {
  it('builds CONFIRMATIONS only from the selected subset', () => {
    const ops = [{ VORNR: '0010' }, { VORNR: '0020' }, { VORNR: '0030' }];
    const selected = new Set([1]);
    const p = buildMassCreatePayload(tpl, '1', ops.filter((_, i) => selected.has(i)) as any);
    expect(p.CONFIRMATIONS).toHaveLength(1);
  });
});
