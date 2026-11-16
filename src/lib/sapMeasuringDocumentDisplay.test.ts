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
