import { describe, expect, it } from 'vitest';
import {
  buildClassMasterDisplayPayload,
  formatClassMasterValue,
  getClassCharacteristicColumns,
  getClassMasterColumns,
  getClassMasterFieldLabels,
  normalizeClassMasterRows,
} from '@/lib/sapClassMaster';

describe('Class Master display SAP contract', () => {
  it('builds the exact request payload', () => {
    expect(buildClassMasterDisplayPayload(' ZUP3 ', ' 002 ')).toEqual({ klasse_d: 'ZUP3', klassenart: '002' });
  });

  it('preserves dynamic fields, empty strings, and nested characteristics', () => {
    const rows = normalizeClassMasterRows(JSON.stringify({
      KLASSE_D: 'ZUP3', KLASSENART: '002', KLSTATUS: '1', KLASSENGR: '', COUNT: 0,
      CHAR: [{ NAME_CHAR: 'PRESSURE' }, { NAME_CHAR: 'MVLMVTW', EXTRA: '' }],
    }));
    expect(getClassMasterColumns(rows)).toEqual(['KLASSE_D', 'KLASSENART', 'KLSTATUS', 'KLASSENGR', 'COUNT']);
    expect(getClassCharacteristicColumns(rows)).toEqual(['NAME_CHAR', 'EXTRA']);
    expect(rows[0].SapFields.KLASSENGR).toBe('');
    expect(formatClassMasterValue(rows[0].SapFields.COUNT)).toBe('0');
  });

  it('accepts common wrapped response arrays', () => {
    expect(normalizeClassMasterRows('{"d":{"results":[{"KLASSE_D":"ZUP3","KLASSENART":"002"}]}}')[0])
      .toMatchObject({ ClassNumber: 'ZUP3', ClassType: '002' });
  });

  it('uses configured descriptions and readable fallbacks', () => {
    expect(getClassMasterFieldLabels(['KLASSE_D', 'NEW_FIELD'], [
      { sapParameter: 'KLASSE_D', uiFieldName: 'Configured Class' },
    ])).toEqual({ KLASSE_D: 'Configured Class', NEW_FIELD: 'New Field' });
    expect(getClassMasterFieldLabels(['NAME_CHAR'], [], true)).toEqual({ NAME_CHAR: 'Characteristic Name' });
  });

  it('rejects malformed JSON', () => {
    expect(() => normalizeClassMasterRows('{bad')).toThrow('SAP returned an invalid JSON response');
  });
});