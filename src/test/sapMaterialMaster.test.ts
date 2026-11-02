import { describe, it, expect } from 'vitest';
import { getMaterial, SAP_MATERIALS } from '@/lib/sapMaterialMaster';
describe('material master', () => {
  it('loads all materials', () => expect(SAP_MATERIALS.length).toBe(2085));
  it('fills description and unit from code', () => expect(getMaterial(' 100000017 ')).toEqual({ code: '100000017', desc: 'Steel Re-bar TMT 10 mm Gr. Fe 500', uom: 'TO' }));
  it('unknown code returns nothing', () => expect(getMaterial('zzz')).toBeUndefined());
});
