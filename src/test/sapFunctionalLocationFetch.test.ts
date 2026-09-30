import { describe, expect, it } from 'vitest';
import { buildFunctionalLocationFetchPayload } from '@/lib/sapFunctionalLocationFetch';
import { normalizeFunctionalLocationRows } from '@/lib/sapFunctionalLocations';

describe('Functional Location FETCH', () => {
  it('overlays FETCH lookup values on the configured POST template', () => {
    const payload = buildFunctionalLocationFetchPayload({
      bodyRootKey: '',
      bodyTemplate: JSON.stringify({ ACTION: 'CREATE', TPLNR: '', TPLKZ: '', FUTURE_FIELD: 'keep' }),
    }, { TPLNR: '1131-1', TPLKZ: 'RSPL' });

    expect(payload).toEqual({ ACTION: 'FETCH', TPLNR: '1131-1', TPLKZ: 'RSPL', FUTURE_FIELD: 'keep' });
  });

  it('normalizes the flat FETCH response without inventing equipment rows', () => {
    const locations = normalizeFunctionalLocationRows(JSON.stringify({
      ACTION: 'FETCH', TPLNR: '1131-1', TPLKZ: 'RSPL', BUKRS: '3116', EQUIPMENT: '',
    }));

    expect(locations).toHaveLength(1);
    expect(locations[0].LocationId).toBe('1131-1');
    expect(locations[0].StructureIndicator).toBe('RSPL');
    expect(locations[0].EquipmentRows).toEqual([]);
  });

  it('keeps nested FETCH equipment rows attached to the fetched location', () => {
    const locations = normalizeFunctionalLocationRows(JSON.stringify({
      FUNCTIONAL_LOCATION: { ACTION: 'FETCH', TPLNR: '1131-1', TPLKZ: 'RSPL' },
      EQUIPMENT: [{ POS: '1', EQUIPMENT: '100000000', HEQUI: 'X', DESCRIPTION: 'RDF CRANE1', EQMT_TYPE: 'CRANE' }],
    }));

    expect(locations[0].EquipmentRows).toEqual([
      { POS: '1', EQUIPMENT: '100000000', HEQUI: 'X', DESCRIPTION: 'RDF CRANE1', EQMT_TYPE: 'CRANE' },
    ]);
  });
});