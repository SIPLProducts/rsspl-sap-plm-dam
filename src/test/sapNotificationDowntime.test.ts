import { describe, it, expect } from 'vitest';
import { buildDowntimePayload, parseDowntimeResult, selectDowntimeConfig } from '@/lib/sapNotificationDowntime';
const cfg: any = { id: '1', name: 'CALCULATE_DOWNTIME In Notification', status: 'Active', method: 'POST', endpointPath: '/dam/notification/notification',
  bodyTemplate: JSON.stringify({ ACTION: 'FETCH', FETCH_TYPE: 'CALCULATE_DOWNTIME', MSAUS: 'X', AUSVN: '20261012', STRMLFNTIME: '100000', ENDMLFNDATE: '20261015', ENDMLFNTIME: '123000' }) };
describe('downtime', () => {
  it('selects the card by template', () => { expect(selectDowntimeConfig([cfg])?.id).toBe('1'); });
  it('overlays screen values and keeps template keys', () => {
    expect(buildDowntimePayload(cfg, { startDate: '2026-10-12', startTime: '10:00:00', endDate: '2026-10-15', endTime: '12:30' }))
      .toEqual({ ACTION: 'FETCH', FETCH_TYPE: 'CALCULATE_DOWNTIME', MSAUS: 'X', AUSVN: '20261012', STRMLFNTIME: '100000', ENDMLFNDATE: '20261015', ENDMLFNTIME: '123000' });
  });
  it('parses success', () => {
    expect(parseDowntimeResult('{"STATUS":"TRUE","MESSAGE":"ok","DOWNTIME":74.50,"UNIT":"H"}')).toEqual({ ok: true, downtime: 74.5, unit: 'H', message: 'ok' });
  });
  it('rejects STATUS false', () => { expect(parseDowntimeResult({ STATUS: 'FALSE', MESSAGE: 'bad' })).toEqual({ ok: false, message: 'bad' }); });
});
