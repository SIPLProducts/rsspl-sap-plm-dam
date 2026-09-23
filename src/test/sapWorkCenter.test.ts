import { describe, expect, it } from 'vitest';
import {
  formatWorkCenterFieldValue,
  filterWorkCenterRows,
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
    expect(getWorkCenterItemColumns(rows)).toEqual(['kapart', 'ngrad', 'pause', 'lstar']);
    expect(rows[0].SapFields).toEqual({ arbpl: 'AFRF', werks: '3601', custom: '' });
    expect(rows[0].items[0]).toEqual({ kapart: '001', ngrad: 100, pause: 0 });
  });

  it('formats empty and numeric values without dropping them', () => {
    expect(formatWorkCenterFieldValue('')).toBe('');
    expect(formatWorkCenterFieldValue(0)).toBe('0');
    expect(formatWorkCenterFieldValue(100)).toBe('100');
    expect(formatWorkCenterFieldValue(null)).toBe('');
  });

  it('returns every record for display and supports exact edit lookups', () => {
    const rows = normalizeWorkCenterRows(JSON.stringify([
      { arbpl: 'AFRF', werks: '3601' },
      { arbpl: 'MECH01', werks: '3750' },
    ]));

    expect(filterWorkCenterRows(rows)).toHaveLength(2);
    expect(filterWorkCenterRows(rows, 'mech01', '3750').map(row => row.ARBPL)).toEqual(['MECH01']);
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
    expect(() => normalizeWorkCenterRows('{bad')).toThrow('SAP returned an invalid JSON response');
  });
});