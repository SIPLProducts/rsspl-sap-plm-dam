import { beforeEach, describe, it, expect } from 'vitest';
import sample from '@/test/fixtures/orderMassFetch.json';
import { buildMassFetchPayload, mapMassFetchRowToForm, parseMassFetchResponse, pickMassFetchConfig } from '@/lib/sapOrderConfirmation';
import { buildLineColumns, formatLineCell } from '@/lib/orderConfirmationLines';

const cfg = (o: any) => ({ status: 'Active', method: 'POST', name: 'x', endpointPath: '/a', bodyTemplate: '{}', ...o });

describe('order confirmation mass fetch', () => {
  beforeEach(() => { localStorage.setItem('sap_session', JSON.stringify({ user: 'FETCH_USER' })); });
  it('picks config by ACTION=MASS_FETCH, not name', () => {
    const c = pickMassFetchConfig([cfg({ name: 'Other' }), cfg({ name: 'Anything', bodyTemplate: '{"ACTION":"MASS_FETCH","ORDER":""}' })] as any);
    expect(c?.name).toBe('Anything');
  });
  it('ignores inactive configs', () => {
    expect(pickMassFetchConfig([cfg({ status: 'Inactive', bodyTemplate: '{"ACTION":"MASS_FETCH"}' })] as any)).toBeUndefined();
  });
  it('sends ACTION and typed order', () => {
    expect(buildMassFetchPayload({ bodyTemplate: '{"ORDER":""}' } as any, '210000000316')).toEqual({ ZUSER_ID: 'FETCH_USER', ORDER: '210000000316' });
    expect(buildMassFetchPayload({ bodyTemplate: '{"ACTION":"FETCH","ORDER":""}' } as any, '210000000315')).toEqual({ ZUSER_ID: 'FETCH_USER', ACTION: 'FETCH', ORDER: '210000000315' });
    expect(buildMassFetchPayload({ bodyTemplate: '{"ACTION":"MASS_FETCH","ORDER":"1"}' } as any, ' 210000000316 ')).toEqual({ ZUSER_ID: 'FETCH_USER', ACTION: 'MASS_FETCH', ORDER: '210000000316' });
  });
  it('flattens rows and reads header', () => {
    const d = parseMassFetchResponse(JSON.stringify(sample))!;
    expect(d.AUFNR).toBe('210000000316');
    expect(d.SYSTEM_STATUS).toBe('PCNF JBFI TECO MCNF');
    expect(d.OPERATIONS[0].CONFIRMATION_NUMBER).toBe(136145);
    expect(d.OPERATIONS[0].WORK_START_TIME).toBe('17:35:23');
    expect(d.OPERATIONS[0].TOTAL_CUMULATIVE_ACTUAL_WORK).toBe('2.000');
  });
  it('labels columns from SAP descriptions and blanks zero dates', () => {
    const d = parseMassFetchResponse(sample)!;
    const cols = buildLineColumns(d.OPERATIONS as any);
    expect(cols.find(c => c.key === 'CONFIRMATION_NUMBER')?.label).toBe('Conf. No.');
    expect(cols.some(c => c.key === 'FORECAST_END_DATE')).toBe(false);
    expect(formatLineCell('2026-11-18', 'date')).toBe('18.11.2026');
  });
  it('preserves only Forecast End zero dates when mapping form values', () => {
    const f = mapMassFetchRowToForm({ PEDD: '', IEDD: '', BUDAT: '' }, { FORECAST_END_DATE: '0000-00-00', WORK_FINISH_DATE: '0000-00-00', POSTING_DATE: '2026-12-28' });
    expect(f).toEqual({ PEDD: '0000-00-00', IEDD: '', BUDAT: '2026-12-28' });
  });
  it('maps a row onto existing form keys only', () => {
    const d = parseMassFetchResponse(sample)!;
    const f = mapMassFetchRowToForm({ VORNR: '', ACT_WORK: 0, ISDD: '' }, d.OPERATIONS[0]);
    expect(f).toEqual({ VORNR: '0010', ACT_WORK: 2, ISDD: '2026-11-18' });
  });
});
