import { describe, expect, it } from 'vitest';
import {
  formatSapFieldValue,
  getCreatePayloadLocationColumns,
  getFunctionalLocationColumns,
  getConfiguredFunctionalLocationEquipmentColumns,
  getFunctionalLocationEquipmentColumns,
  getFunctionalLocationEquipmentFieldLabels,
  getFunctionalLocationFieldLabels,
  getSapFieldValue,
  isSapChecked,
  normalizeFunctionalLocationRows,
} from '@/lib/sapFunctionalLocations';

describe('functional location display response', () => {
  it('accepts a live single object and exposes every nested equipment field', () => {
    const body = JSON.stringify({
      FUNCTIONAL_LOCATION: {
        TPLNR: '7000-ZHD1-TEST-0001', EQART: '', START_FROM: '0000-00-00',
        IWERK: 'ZHD1', KTX01: 'TESING FN LOC CREATION', ACQUISVAL: 0, EQUIPMENT: '',
      },
      EQUIPMENT: [
        { POS: '', EQUIPMENT: '200062', HEQUI: '', DESCRIPTION: 'testing vehicle', EQMT_TYPE: '' },
        { POS: '', EQUIPMENT: '200063', HEQUI: '', DESCRIPTION: 'test equipment', EQMT_TYPE: 'DGSET' },
      ],
    });
    const locations = normalizeFunctionalLocationRows(body);

    expect(locations).toHaveLength(1);
    expect(locations[0].LocationId).toBe('7000-ZHD1-TEST-0001');
    expect(locations[0].MaintenancePlant).toBe('ZHD1');
    expect(locations[0].EquipmentRows?.[0].EQUIPMENT).toBe('200062');
    expect(locations[0].EquipmentRows?.[1].DESCRIPTION).toBe('test equipment');
    expect(locations[0].EquipmentRows?.[1].EQMT_TYPE).toBe('DGSET');
    expect(getFunctionalLocationColumns(locations)).toEqual([
      'TPLNR', 'EQART', 'START_FROM', 'IWERK', 'KTX01', 'ACQUISVAL', 'EQUIPMENT',
    ]);
    expect(getFunctionalLocationEquipmentColumns(locations)).toEqual([
      'POS', 'EQUIPMENT', 'HEQUI', 'DESCRIPTION', 'EQMT_TYPE',
    ]);
  });

  it('unwraps FUNCTIONAL_LOCATION records returned by the live display API', () => {
    const body = JSON.stringify([
      {
        FUNCTIONAL_LOCATION: {
          TPLNR: 'SIPL-11',
          EQART: '',
          START_FROM: '0000-00-00',
          KTX01: '',
          ACQUISVAL: 0,
        },
      },
    ]);
    const locations = normalizeFunctionalLocationRows(body);

    expect(locations).toHaveLength(1);
    expect(locations[0].LocationId).toBe('SIPL-11');
    expect(locations[0].StartFrom).toBe('0000-00-00');
    expect(locations[0].SapFields).toEqual({
      TPLNR: 'SIPL-11',
      EQART: '',
      START_FROM: '0000-00-00',
      KTX01: '',
      ACQUISVAL: 0,
    });
    expect(getFunctionalLocationColumns(locations)).toEqual([
      'TPLNR',
      'EQART',
      'START_FROM',
      'KTX01',
      'ACQUISVAL',
    ]);
  });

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

  it('matches indexed columns to array mappings and generates readable nested labels', () => {
    const labels = getFunctionalLocationFieldLabels(
      ['EQUIPMENT[0].EQUIPMENT', 'EQUIPMENT[1].EQMT_TYPE'],
      [{ sapParameter: 'EQUIPMENT[].EQUIPMENT', uiFieldName: 'Installed Equipment' }],
    );
    expect(labels).toEqual({
      'EQUIPMENT[0].EQUIPMENT': 'Installed Equipment',
      'EQUIPMENT[1].EQMT_TYPE': 'Equipment Item 2 Eqmt Type',
    });
  });

  it('orders SAP equipment columns, applies SAP labels, and appends live extra fields', () => {
    const locations = normalizeFunctionalLocationRows(JSON.stringify({
      FUNCTIONAL_LOCATION: { TPLNR: '3750-RDFPIT', KTX01: 'RDF PIT AREA' },
      EQUIPMENT: [{ DESCRIPTION: 'RDF CRANE1', CUSTOM_FIELD: 'live', MFR: 'KONE CRANES', HEQUI: 'X', EQUIPMENT: '100000000', POS: '' }],
    }));
    const columns = getFunctionalLocationEquipmentColumns(locations);
    expect(columns).toEqual(['POS', 'EQUIPMENT', 'HEQUI', 'DESCRIPTION', 'MFR', 'CUSTOM_FIELD']);
    expect(getFunctionalLocationEquipmentFieldLabels(columns)).toEqual({
      POS: 'Pos.', EQUIPMENT: 'Equipment', HEQUI: 'Sb-Eq', DESCRIPTION: 'Description', MFR: 'Mfr', CUSTOM_FIELD: 'Custom Field',
    });
    expect(isSapChecked('X')).toBe(true);
    expect(isSapChecked('')).toBe(false);
  });

  it('keeps equipment rows separate for each functional location', () => {
    const locations = normalizeFunctionalLocationRows(JSON.stringify([
      { FUNCTIONAL_LOCATION: { TPLNR: 'FL-1' }, EQUIPMENT: [{ EQUIPMENT: '100' }] },
      { FUNCTIONAL_LOCATION: { TPLNR: 'FL-2' }, EQUIPMENT: [{ EQUIPMENT: '200' }, { EQUIPMENT: '201' }] },
      { FUNCTIONAL_LOCATION: { TPLNR: 'FL-3' }, EQUIPMENT: [] },
    ]));
    expect(locations.map(location => location.EquipmentRows?.length)).toEqual([1, 2, 0]);
    expect(locations[1].EquipmentRows?.[1].EQUIPMENT).toBe('201');
  });

  it('uses only the configured nested Equipment response fields in response order', () => {
    const locations = normalizeFunctionalLocationRows(JSON.stringify({
      FUNCTIONAL_LOCATION: { TPLNR: 'FL-1' },
      EQUIPMENT: [{ POS: '1', EQUIPMENT: '100', HEQUI: '', DESCRIPTION: 'Pump', EQMT_TYPE: 'PUMP', GET_ONLY: 'remove' }],
    }));
    const columns = getConfiguredFunctionalLocationEquipmentColumns({
      responsePreview: JSON.stringify({
        FUNCTIONAL_LOCATION: { TPLNR: '' },
        EQUIPMENT: [{ POS: '', EQUIPMENT: '', HEQUI: '', DESCRIPTION: '', EQMT_TYPE: '' }],
      }),
    }, locations);

    expect(columns).toEqual(['POS', 'EQUIPMENT', 'HEQUI', 'DESCRIPTION', 'EQMT_TYPE']);
    expect(columns).not.toContain('GET_ONLY');
  });

  it('falls back to live Equipment columns when no configured response contract exists', () => {
    const locations = normalizeFunctionalLocationRows(JSON.stringify({
      FUNCTIONAL_LOCATION: { TPLNR: 'FL-1' },
      EQUIPMENT: [{ POS: '1', EQUIPMENT: '100', DESCRIPTION: 'Pump' }],
    }));
    expect(getConfiguredFunctionalLocationEquipmentColumns(undefined, locations)).toEqual(['POS', 'EQUIPMENT', 'DESCRIPTION']);
  });

  it('uses only active Create payload fields in payload order', () => {
    const locations = normalizeFunctionalLocationRows(JSON.stringify([{
      tplnr: 'FL-100', KTX01: 'Live description', EXTRA_GET_FIELD: 'remove me', BUKRS: '3750',
    }]));
    const columns = getCreatePayloadLocationColumns({
      bodyRootKey: '',
      bodyTemplate: JSON.stringify({ ACTION: 'CREATE', TPLNR: '', KTX01: '', BUKRS: '', EMPTY_FROM_GET: '' }),
    }, locations);

    expect(columns).toEqual(['ACTION', 'TPLNR', 'KTX01', 'BUKRS', 'EMPTY_FROM_GET']);
    expect(columns).not.toContain('EXTRA_GET_FIELD');
    expect(getSapFieldValue(locations[0].SapFields, 'TPLNR')).toBe('FL-100');
    expect(getSapFieldValue(locations[0].SapFields, 'EMPTY_FROM_GET')).toBeUndefined();
  });

  it('derives fields from a configured Create payload root without exposing nested values', () => {
    const columns = getCreatePayloadLocationColumns({
      bodyRootKey: 'CREATE',
      bodyTemplate: JSON.stringify({ CREATE: { TPLNR: '', KTX01: '', NESTED: { IGNORE: '' }, ITEMS: [] } }),
    });
    expect(columns).toEqual(['TPLNR', 'KTX01']);
  });
});