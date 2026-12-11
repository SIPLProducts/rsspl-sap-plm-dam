import { describe, it, expect } from 'vitest';
import { buildMeasuringDocumentReversePayload, isMeasuringDocumentReverseConfig, parseReverseResult } from '@/lib/sapMeasuringDocumentReverse';

describe('measuring document reverse', () => {
  it('sends only MEASDOC', () => {
    const cfg = { bodyTemplate: '{"MEASDOC":""}', fields: [], bodyRootKey: '' } as never;
    expect(buildMeasuringDocumentReversePayload(cfg, ' 167 ')).toEqual({ MEASDOC: '167' });
  });
  it('success only on TYPE S with SAP message', () => {
    expect(parseReverseResult({ TYPE: 'S', MESSAGE: '1 measurement documents canceled, 0 measurement documents changed' }))
      .toEqual({ ok: true, type: 'S', message: '1 measurement documents canceled, 0 measurement documents changed' });
    expect(parseReverseResult({ TYPE: 'E', MESSAGE: 'Bad' }).ok).toBe(false);
  });
  it('only PUT configs qualify', () => {
    expect(isMeasuringDocumentReverseConfig({ method: 'PUT', endpointPath: '/dam/mes_document/doc' })).toBe(true);
    expect(isMeasuringDocumentReverseConfig({ method: 'GET', endpointPath: '/dam/mes_document/doc' })).toBe(false);
    expect(isMeasuringDocumentReverseConfig({ method: 'POST', endpointPath: '/dam/mes_document/doc' })).toBe(false);
  });
});
