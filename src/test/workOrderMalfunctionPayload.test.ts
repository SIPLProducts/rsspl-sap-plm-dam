import { describe, expect, it } from 'vitest';
import { buildCreateWorkOrderPayload } from '@/lib/sapWorkOrderCreate';
import { buildChangeWorkOrderPayload, verifyChangeWorkOrderApplied } from '@/lib/sapWorkOrderChange';
import { applyWorkOrderMalfunction, WORK_ORDER_MALFUNCTION_FIELDS } from '@/lib/workOrderMalfunctionPayload';
import { applyNotificationMalfunctionPrefill, workOrderPrefillFromNotification } from '@/lib/notificationToWorkOrder';

const values = { MSAUS: 'X', STRMLFNDATE: '2026-12-21', ENDMLFNDATE: '2026-12-22', STRMLFNTIME: '08:12:34', ENDMLFNTIME: '09:13', DOWNTIME: '25.25' };
const expected = { ...values, STRMLFNDATE: '20261221', ENDMLFNDATE: '20261222', ENDMLFNTIME: '09:13:00' };
const modes = ['create', 'itemized', 'legacy', 'wrapped'] as const;
function build(mode: typeof modes[number], Malfunction: typeof values | Record<string, unknown>) {
  const template = mode === 'legacy' ? [{ number: '', text: '', custom: 'retained' }]
    : mode === 'wrapped' ? { number: '', text: '', custom: 'retained' }
    : { AUFNR: '', KTEXT: '', custom: 'retained', OPERATIONS: [], COMPONENTS: [] };
  const config = { bodyTemplate: JSON.stringify(mode === 'wrapped' ? { CHANGE: template, META: 'keep' } : template), bodyRootKey: mode === 'wrapped' ? 'CHANGE' : '' };
  const screen = { OrderNumber: '42', Description: 'Edited description', ConfiguredPayload: { custom: 'retained' }, Malfunction, Operations: [], Components: [] };
  const result = mode === 'create' ? buildCreateWorkOrderPayload(config, screen) : buildChangeWorkOrderPayload(config, screen);
  const root = result as Record<string, unknown>;
  return mode === 'legacy' ? result[0] : mode === 'wrapped' ? root.CHANGE as Record<string, unknown> : root;
}

describe('six malfunction values reach Work Order requests', () => {
  it('serializes converted notification values through existing mappings without adding Unit', () => {
    const prefill = workOrderPrefillFromNotification({ SapResponse: { Breakdown: false, Strmlfndate: '2026-12-31', Endmlfndate: '0000-00-00', Strmlfntime: '140827', Endmlfntime: '00:00:00', Downtime: 0, Unit: 'H' } });
    const configured = applyNotificationMalfunctionPrefill({ KTEXT: '', QMNUM: '', custom: 'retained', OPERATIONS: [], COMPONENTS: [] }, prefill.Malfunction);
    const result = buildCreateWorkOrderPayload({ bodyTemplate: JSON.stringify(configured) }, { ConfiguredPayload: configured, Malfunction: { MSAUS: prefill.Malfunction.MSAUS, STRMLFNDATE: prefill.Malfunction.AUSVN, ENDMLFNDATE: prefill.Malfunction.AUSBS, STRMLFNTIME: prefill.Malfunction.AUZTV, ENDMLFNTIME: prefill.Malfunction.AUZTB, DOWNTIME: prefill.Malfunction.AUSZT }, Operations: [], Components: [] });
    expect(result).toMatchObject({ MSAUS: '', STRMLFNDATE: '20261231', ENDMLFNDATE: '', STRMLFNTIME: '14:08:27', ENDMLFNTIME: '00:00:00', DOWNTIME: '0', custom: 'retained' });
    expect(result).not.toHaveProperty('UNIT');
    expect(result).not.toHaveProperty('MAUEH');
    expect(result).not.toHaveProperty('Malfunction');
  });
  for (const mode of modes) {
    for (const { key } of WORK_ORDER_MALFUNCTION_FIELDS) {
      it(`${mode} sends ${key} even when absent from the old template`, () => {
        expect(build(mode, values)[key]).toEqual(expected[key]);
      });
    }
    it(`${mode} sends explicit clears and zero without changing unrelated fields`, () => {
      const result = build(mode, { MSAUS: '', STRMLFNDATE: '', ENDMLFNDATE: '', STRMLFNTIME: '', ENDMLFNTIME: '', DOWNTIME: 0 });
      expect(result).toMatchObject({ MSAUS: '', STRMLFNDATE: '', ENDMLFNDATE: '', STRMLFNTIME: '', ENDMLFNTIME: '', DOWNTIME: 0 });
      expect(result.custom).toBe('retained');
      expect(result[mode === 'legacy' || mode === 'wrapped' ? 'text' : 'KTEXT']).toBe('Edited description');
      expect(result).not.toHaveProperty('UNIT');
      expect(result).not.toHaveProperty('UNKNOWN');
      expect(build(mode, { ...values, DOWNTIME: '' }).DOWNTIME).toBe('');
    });
  }
  it('keeps existing configured aliases consistent without adding extra aliases', () => {
    const target = { AUSVN: 'old', BREAKDOWN: 'old', auszt: 9 };
    applyWorkOrderMalfunction(target, values);
    expect(target).toMatchObject({ AUSVN: '20261221', BREAKDOWN: 'X', auszt: '25.25', ...expected });
    expect(target).not.toHaveProperty('AUZTV');
  });
  it('leaves callers without explicit malfunction screen values unchanged', () => {
    const target = { custom: 'keep' };
    applyWorkOrderMalfunction(target);
    expect(target).toEqual({ custom: 'keep' });
  });
  it('normalizes compact SAP times and unchecked indicators', () => {
    expect(build('create', { ...values, MSAUS: false, STRMLFNTIME: '081234' })).toMatchObject({ MSAUS: '', STRMLFNTIME: '08:12:34' });
  });
  it('verifies touched malfunction headers using live aliases, including clears', () => {
    const payload = { AUFNR: '42', ...expected };
    const live = { AUFNR: '42', BREAKDOWN: 'X', AUSVN: '2026-12-21', AUSBS: '20261222', AUZTV: '081234', AUZTB: '09:13:00', AUSZT: 25.25 };
    expect(verifyChangeWorkOrderApplied({ header: { AUSVN: values.STRMLFNDATE, AUSZT: values.DOWNTIME } }, payload, live).applied).toBe(true);
    expect(verifyChangeWorkOrderApplied({ header: { AUSVN: '' } }, { ...payload, STRMLFNDATE: '' }, live)).toEqual({ applied: false, mismatched: ['STRMLFNDATE'] });
    expect(verifyChangeWorkOrderApplied({ header: { MSAUS: '' } }, { number: '42', ...expected, MSAUS: '' }, live)).toEqual({ applied: false, mismatched: ['MSAUS'] });
  });
});