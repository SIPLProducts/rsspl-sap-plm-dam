import { describe, it, expect } from 'vitest';
import { buildPriorityTimingPayload, parsePriorityTimingResult, selectPriorityTimingConfig } from '@/lib/sapNotificationPriority';
const cfg = { status: 'Active', method: 'POST', bodyTemplate: JSON.stringify({ ACTION: 'FETCH', FETCH_TYPE: 'PRIORITY_TIMING', QMART: '', PRIOK: '' }) } as never;
describe('priority timing', () => {
  it('selects and builds', () => {
    expect(selectPriorityTimingConfig([cfg])).toBe(cfg);
    expect(buildPriorityTimingPayload(cfg, 'M2', '1')).toEqual({ ACTION: 'FETCH', FETCH_TYPE: 'PRIORITY_TIMING', QMART: 'M2', PRIOK: '1' });
  });
  it('parses and skips blank dates', () => {
    const r = parsePriorityTimingResult({ STATUS: 'TRUE', REQUIRED_START_DATE: '2026-10-27', REQUIRED_START_TIME: '11:34:50', REQUIRED_END_DATE: '2026-10-27', REQUIRED_END_TIME: '19:34:50', MALFUNCTION_START_DATE: '2026-10-27', MALFUNCTION_START_TIME: '11:34:50' });
    expect(r).toMatchObject({ ok: true, reqStartDate: '2026-10-27', reqEndTime: '19:34:50', malfStartTime: '11:34:50' });
    expect(parsePriorityTimingResult({ STATUS: 'TRUE', REQUIRED_START_DATE: '0000-00-00' })).toMatchObject({ ok: true, reqStartDate: undefined });
    expect(parsePriorityTimingResult({ STATUS: 'FALSE', MESSAGE: 'x' })).toEqual({ ok: false, message: 'x' });
  });
});
