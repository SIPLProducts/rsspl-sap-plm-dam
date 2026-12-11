import { describe, it, expect } from 'vitest';
import { parseMeasuringDocumentDisplay, buildMeasuringDocumentDisplayPayload } from './sapMeasuringDocumentDisplay';

describe('Measuring Document Display', () => {
  it('maps the SAP sample row', () => {
    const r = parseMeasuringDocumentDisplay(JSON.stringify([{ MEASURINGPOINT: '43', MEASPOSITION: 'DE BEARING 1', DESCRIPITION: '', EQUIPMENT: '100000073', EDESCRIPITION: 'GRATE2 DRY ZONE DCC2', DATE: '2026-11-04', TIME: '16:40:08', CHARACTERISTIC: 'RUNNING_HOURS', CHARACTUNIT: 'HR', COUNTEREAD: '       252000.00', DIFFERENCE: '        72000.00', READ: 'SARVIINFO4' }]));
    expect(r.found).toBe(true);
    expect(r.detail).toMatchObject({ point: '43', equipment: '100000073', date: '04.11.2026', time: '16:40:08', counter: '252000.00', difference: '72000.00', readBy: 'SARVIINFO4' });
  });
  it('treats an all-blank row as not found', () => {
    const r = parseMeasuringDocumentDisplay([{ MEASURINGPOINT: '', DATE: '0000-00-00', TIME: '00:00:00', READ: '' }]);
    expect(r.found).toBe(false);
  });
  it('sends the typed MEASDOC', () => {
    const p = buildMeasuringDocumentDisplayPayload({ bodyTemplate: '{"MEASDOC":"1"}' } as never, ' 159 ');
    expect(p.MEASDOC).toBe('159');
  });
});

import { buildMeasuringDocumentDisplayPayload as buildWrapped, parseMeasuringDocumentDisplay as parseD } from '@/lib/sapMeasuringDocumentDisplay';
import { describe as d2, it as i2, expect as e2 } from 'vitest';
d2('Display Document wrapped request and DESIRI fields', () => {
  i2('puts MEASDOC inside display', () => {
    const cfg = { bodyTemplate: '{"display":{"MEASDOC":"1"}}', fields: [], bodyRootKey: '' } as never;
    e2(buildWrapped(cfg, '166')).toEqual({ display: { MEASDOC: '166' } });
  });
  i2('maps DESIRI branches', () => {
    const r = parseD([{ MEASURINGPOINT: '43', COUNTEREAD: '   80.00', DIFFERENCE: ' 10.00', DESIRI: '', DESIR: '', TOT_READ: '90' }]);
    e2(r.detail).toMatchObject({ counter: '80.00', difference: '10.00', desiri: '', totalCounter: '90' });
    e2(parseD([{ MEASURINGPOINT: '43', DESIRI: 'x', DESIR: '5' }]).detail).toMatchObject({ desiri: 'X', targetValue: '5' });
  });
});
