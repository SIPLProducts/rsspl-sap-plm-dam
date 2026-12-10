import { describe, expect, it } from 'vitest';
import { buildMeasuringDocumentPayload, parseMeasuringDocumentResponse, selectMeasuringDocumentCreateConfig, MEASURING_DOCUMENT_CONFIGS } from './sapMeasuringDocumentCreate';
import type { SapApiConfig } from './sapConfig';

const cfg = { ...MEASURING_DOCUMENT_CONFIGS[0], bodyTemplate: JSON.stringify({ POINT: '99', PSORT: 'old', SHORT_TEXT: 'sample', RECDC: '1', READING_AFTER_ACTION: 'X' }) } as unknown as SapApiConfig;

describe('Create Measurement Document', () => {
  it('maps screen values and never sends template samples', () => {
    expect(buildMeasuringDocumentPayload(cfg, { point: '43', position: '', shortText: '', reading: '70', afterTask: false }))
      .toEqual({ POINT: '43', PSORT: '', SHORT_TEXT: '', RECDC: '70', READING_AFTER_ACTION: '', ZUSER: expect.any(String) });
  });
  it('selects the config by address', () => {
    expect(selectMeasuringDocumentCreateConfig([cfg], '')).toBe(cfg);
  });
  it('confirms success with the document number from MSGTXT', () => {
    const r = parseMeasuringDocumentResponse(JSON.stringify([{ MSGTXT: 'Measurement Document 167 created successfully', NUMBER: '200', STATUS: 'TRUE' }]));
    expect(r).toMatchObject({ success: true, documentNumber: '167' });
  });
  it('never confirms empty or FALSE replies', () => {
    expect(parseMeasuringDocumentResponse('').success).toBe(false);
    expect(parseMeasuringDocumentResponse(JSON.stringify([{ MSGTXT: 'Point 43 does not exist', STATUS: 'FALSE' }])).success).toBe(false);
  });
});

import { pickMeasuringReading } from './sapMeasuringDocumentCreate';
describe('RECDC source', () => {
  const base = { point: '33', position: '54', shortText: '', afterTask: false };
  it('Counter reading 67 is sent as RECDC', () => {
    expect(JSON.parse(JSON.stringify(buildMeasuringDocumentPayload(cfg, { ...base, reading: pickMeasuringReading('67', '') }))).RECDC).toBe('67');
  });
  it('Counter reading wins over MeasRdg', () => expect(pickMeasuringReading('67', '5')).toBe('67'));
  it('falls back to MeasRdg', () => expect(pickMeasuringReading('', '5')).toBe('5'));
  it('no reading gives empty, so Save stops', () => expect(pickMeasuringReading(' ', '')).toBe(''));
});

describe('ZUSER', () => {
  it('sends the logged-in user id without changing other fields', async () => {
    const { vi } = await import('vitest');
    vi.resetModules();
    vi.doMock('@/lib/sapGatePass', () => ({ gatePassUserId: () => 'KVVK01' }));
    const m = await import('@/lib/sapMeasuringDocumentCreate');
    const body = m.buildMeasuringDocumentPayload(m.MEASURING_DOCUMENT_CONFIGS[0] as never, { point: '43', position: '', shortText: '', reading: '70', afterTask: false });
    expect(body).toMatchObject({ POINT: '43', RECDC: '70', READING_AFTER_ACTION: '', ZUSER: 'KVVK01' });
    vi.doUnmock('@/lib/sapGatePass');
  });
});
