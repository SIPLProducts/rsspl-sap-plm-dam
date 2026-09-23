import { describe, expect, it } from 'vitest';
import {
  formatSapFieldValue,
  getFunctionalLocationColumns,
  getFunctionalLocationFieldLabels,
  normalizeFunctionalLocationRows,
} from '@/lib/sapFunctionalLocations';

describe('functional location display response', () => {
  it('preserves every response field and its order', () => {
    const body = JSON.stringify([
      { TPLNR: 'SIPL-11', EQART: '', ACQUISVAL: 0 },
      { TPLNR: 'FIRE-PUMP-ROOM', EQART: 'MINOR00007', ACQUISVAL: 0, EXTRA_FIELD: 'live' },
    ]);
    const locations = normalizeFunctionalLocationRows(body);

    expect(getFunctionalLocationColumns(locations)).toEqual(['TPLNR', 'EQART', 'ACQUISVAL', 'EXTRA_FIELD']);
    expect(locations[0].SapFields).toEqual({ TPLNR: 'SIPL-11', EQART: '', ACQUISVAL: 0 });
    expect(locations[1].SapFields?.EXTRA_FIELD).toBe('live');
  });

  it('displays zero and preserves empty values', () => {
    expect(formatSapFieldValue(0)).toBe('0');
    expect(formatSapFieldValue('')).toBe('');
    expect(formatSapFieldValue(false)).toBe('false');
    expect(formatSapFieldValue(null)).toBe('');
  });

  it('uses configured descriptions and readable fallbacks without skipping fields', () => {
    const labels = getFunctionalLocationFieldLabels(
      ['TPLNR', 'START_FROM', 'NEW_SAP_FIELD'],
      [
        { sapParameter: 'tplnr', uiFieldName: 'Functional Location' },
        { sapParameter: 'START_FROM', uiFieldName: 'Start-up Date of the Technical Object' },
      ],
    );

    expect(labels).toEqual({
      TPLNR: 'Functional Location',
      START_FROM: 'Start-up Date of the Technical Object',
      NEW_SAP_FIELD: 'New Sap Field',
    });
  });
});