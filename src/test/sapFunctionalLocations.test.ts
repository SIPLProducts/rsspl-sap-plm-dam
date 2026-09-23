import { describe, expect, it } from 'vitest';
import {
  formatSapFieldValue,
  getFunctionalLocationColumns,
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
});