import { describe, expect, it } from 'vitest';
import { hasMaterialData } from '@/components/shared/materialRowPresentation';

describe('material row presentation', () => {
  it('excludes completely blank rows from printed material data', () => {
    expect(hasMaterialData({ code: '', desc: '  ', uom: '', qty: '', remarks: '' })).toBe(false);
  });
  it('retains partially completed rows, including equipment and material type', () => {
    for (const key of ['code', 'desc', 'uom', 'qty', 'equipmentNo', 'materialType', 'remarks']) {
      expect(hasMaterialData({ [key]: 'value' })).toBe(true);
    }
  });
  it('does not mutate or truncate supplied material records', () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({ code: String(i), qty: '1' }));
    expect(rows.filter(hasMaterialData)).toEqual(rows);
    expect(rows).toHaveLength(12);
  });
});
