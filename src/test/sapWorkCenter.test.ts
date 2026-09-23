import { describe, expect, it } from 'vitest';
import {
  formatWorkCenterFieldValue,
  getWorkCenterColumns,
  getWorkCenterFieldLabels,
  getWorkCenterItemColumns,
  normalizeWorkCenterRows,
} from '@/lib/sapWorkCenter';

describe('work center display response', () => {
  it('preserves dynamic header and nested item fields in response order', () => {
    const rows = normalizeWorkCenterRows(JSON.stringify([
      { arbpl: 'AFRF', werks: '3601', custom: '', items: [{ kapart: '001', ngrad: 100, pause: 0 }] },
      { arbpl: 'SECOND', werks: '3601', later: 'live', items: [{ kapart: '002', lstar: '' }] },
    ]));

    expect(getWorkCenterColumns(rows)).toEqual(['arbpl', 'werks', 'custom', 'later']);
    expect(getWorkCenterItemColumns(rows)).toEqual(['KAPART', 'NGRAD', 'PAUSE', 'LSTAR']);
    expect(rows[0].SapFields).toEqual({ arbpl: 'AFRF', werks: '3601', custom: '' });
    expect(rows[0].items[0]).toEqual({ KAPART: '001', NGRAD: 100, PAUSE: 0 });
  });

  it('formats empty and numeric values without dropping them', () => {
    expect(formatWorkCenterFieldValue('')).toBe('');
    expect(formatWorkCenterFieldValue(0)).toBe('0');
    expect(formatWorkCenterFieldValue(100)).toBe('100');
    expect(formatWorkCenterFieldValue(null)).toBe('');
  });

  it('uses configured labels for header and nested paths with readable fallbacks', () => {
    const fields = [
      { sapParameter: 'arbpl', uiFieldName: 'Work Center' },
      { sapParameter: 'items[].kapart', uiFieldName: 'Capacity Category' },
    ];
    expect(getWorkCenterFieldLabels(['arbpl', 'new_field'], fields)).toEqual({
      arbpl: 'Work Center',
      new_field: 'New Field',
    });
    expect(getWorkCenterFieldLabels(['KAPART', 'NEW_ITEM'], fields, true)).toEqual({
      KAPART: 'Capacity Category',
      NEW_ITEM: 'New Item',
    });
  });

  it('uses the supplied SAP descriptions when settings contain no override', () => {
    expect(getWorkCenterFieldLabels(['VERWE', 'KTEXT'])).toEqual({
      VERWE: 'Usage',
      KTEXT: 'Work Center Description',
    });
    expect(getWorkCenterFieldLabels(['NGRAD', 'KTEXT'], [], true)).toEqual({
      NGRAD: 'Capacity Utilization / Operating Rate',
      KTEXT: 'Capacity Category Description',
    });
  });

  it('rejects malformed JSON', () => {
    expect(() => normalizeWorkCenterRows('{bad')).not.toThrow();
    expect(normalizeWorkCenterRows('{bad')).toEqual([]);
  });
});