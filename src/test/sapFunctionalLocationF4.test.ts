import { describe, expect, it } from 'vitest';
import { normalizeFunctionalLocationF4Options } from '@/lib/sapFunctionalLocationF4';

describe('Functional Location F4 response', () => {
  const suppliedResponse = JSON.stringify([
    {
      tplkz: [
        { value: 'A', text: 'Structure A', editm: 'XXXX-XXX-AA-NN' },
        { value: 'B', text: 'Structure B', editm: 'AAN-ANNN-NNNN' },
      ],
      fltyp: [
        { value: 'I', text: 'RE Real Estate' },
        { value: 'M', text: 'RSPL-Technical system-standard' },
        { value: 'S', text: 'Customer location' },
      ],
      bukrs: [
        { value: '0001', text: 'SAP A.G.' },
        { value: '0MB1', text: 'IS-B Musterbank Deutschl.' },
      ],
      kostl: [
        { value: '3750010101', text: 'Hyd.MSW.Sol.Eng.Adm' },
        { value: '3750010102', text: 'Hyd.MSW.Sol.Eng.F&A' },
        { value: '3750010103', text: 'Hyd.MSW.Sol.Eng.SCM' },
      ],
      arbpl: [
        { value: '', text: '' },
        { value: '3750EL', text: 'Electrical Department' },
      ],
      ingrp: [
        { value: '', text: '' },
        { value: '001', text: 'Others' },
      ],
      rbnr: [
        { value: '', text: '' },
        { value: '$$-OSS-SM', text: 'R/3 Notifications' },
        { value: '000000001', text: 'General Catalog Profile' },
      ],
      iwerk: [
        { value: '0001', text: 'Werk 0001' },
        { value: '3000', text: 'HO-Re Sustainability Limited' },
      ],
      swerk: [
        { value: '0001', text: 'Werk 0001' },
        { value: '3000', text: 'HO-Re Sustainability Limited' },
      ],
      abckz: [
        { value: '1', text: 'High' },
        { value: '2', text: 'Medium' },
      ],
      eqart: [
        { value: 'AC', text: 'AC Unit' },
        { value: 'AHU', text: 'Air Handling Unit' },
      ],
    },
  ]);

  it('extracts EQART values and descriptions in SAP order', () => {
    expect(normalizeFunctionalLocationF4Options(suppliedResponse)).toEqual([
      { value: 'AC', text: 'AC Unit' },
      { value: 'AHU', text: 'Air Handling Unit' },
    ]);
  });

  it('extracts TPLKZ values and descriptions in SAP order while ignoring edit masks', () => {
    expect(normalizeFunctionalLocationF4Options(suppliedResponse, 'tplkz')).toEqual([
      { value: 'A', text: 'Structure A' },
      { value: 'B', text: 'Structure B' },
    ]);
  });

  it('accepts case-insensitive TPLKZ and option keys', () => {
    const body = JSON.stringify([{ TPLKZ: [{ VALUE: 'C', TEXT: 'Structure C', EDITM: 'XX-XX' }] }]);
    expect(normalizeFunctionalLocationF4Options(body, 'tplkz')).toEqual([
      { value: 'C', text: 'Structure C' },
    ]);
  });

  it('extracts IWERK values and descriptions in SAP order', () => {
    expect(normalizeFunctionalLocationF4Options(suppliedResponse, 'iwerk')).toEqual([
      { value: '0001', text: 'Werk 0001' },
      { value: '3000', text: 'HO-Re Sustainability Limited' },
    ]);
  });

  it('accepts case-insensitive IWERK and option keys', () => {
    const body = JSON.stringify([{ IWERK: [{ VALUE: '3750', TEXT: 'Plant 3750' }] }]);
    expect(normalizeFunctionalLocationF4Options(body, 'iwerk')).toEqual([
      { value: '3750', text: 'Plant 3750' },
    ]);
  });

  it('extracts non-empty RBNR values and descriptions in SAP order', () => {
    expect(normalizeFunctionalLocationF4Options(suppliedResponse, 'rbnr')).toEqual([
      { value: '$$-OSS-SM', text: 'R/3 Notifications' },
      { value: '000000001', text: 'General Catalog Profile' },
    ]);
  });

  it('accepts case-insensitive RBNR and option keys', () => {
    const body = JSON.stringify([{ RBNR: [{ VALUE: 'CAT-01', TEXT: 'Catalog 01' }] }]);
    expect(normalizeFunctionalLocationF4Options(body, 'rbnr')).toEqual([
      { value: 'CAT-01', text: 'Catalog 01' },
    ]);
  });

  it('extracts SWERK values and descriptions in SAP order', () => {
    expect(normalizeFunctionalLocationF4Options(suppliedResponse, 'swerk')).toEqual([
      { value: '0001', text: 'Werk 0001' },
      { value: '3000', text: 'HO-Re Sustainability Limited' },
    ]);
  });

  it('accepts case-insensitive SWERK and option keys', () => {
    const body = JSON.stringify([{ SWERK: [{ VALUE: '3750', TEXT: 'Plant 3750' }] }]);
    expect(normalizeFunctionalLocationF4Options(body, 'swerk')).toEqual([
      { value: '3750', text: 'Plant 3750' },
    ]);
  });

  it('extracts ABCKZ values and descriptions in SAP order', () => {
    expect(normalizeFunctionalLocationF4Options(suppliedResponse, 'abckz')).toEqual([
      { value: '1', text: 'High' },
      { value: '2', text: 'Medium' },
    ]);
  });

  it('extracts FLTYP values and descriptions in SAP order', () => {
    expect(normalizeFunctionalLocationF4Options(suppliedResponse, 'fltyp')).toEqual([
      { value: 'I', text: 'RE Real Estate' },
      { value: 'M', text: 'RSPL-Technical system-standard' },
      { value: 'S', text: 'Customer location' },
    ]);
  });

  it('accepts case-insensitive FLTYP and option keys', () => {
    const body = JSON.stringify([{ FLTYP: [{ VALUE: 'P', TEXT: 'Production location' }] }]);
    expect(normalizeFunctionalLocationF4Options(body, 'fltyp')).toEqual([
      { value: 'P', text: 'Production location' },
    ]);
  });

  it('extracts BUKRS values and descriptions in SAP order', () => {
    expect(normalizeFunctionalLocationF4Options(suppliedResponse, 'bukrs')).toEqual([
      { value: '0001', text: 'SAP A.G.' },
      { value: '0MB1', text: 'IS-B Musterbank Deutschl.' },
    ]);
  });

  it('accepts case-insensitive BUKRS and option keys', () => {
    const body = JSON.stringify([{ BUKRS: [{ VALUE: '3000', TEXT: 'Company 3000' }] }]);
    expect(normalizeFunctionalLocationF4Options(body, 'bukrs')).toEqual([
      { value: '3000', text: 'Company 3000' },
    ]);
  });

  it('extracts KOSTL values and descriptions in SAP order', () => {
    expect(normalizeFunctionalLocationF4Options(suppliedResponse, 'kostl')).toEqual([
      { value: '3750010101', text: 'Hyd.MSW.Sol.Eng.Adm' },
      { value: '3750010102', text: 'Hyd.MSW.Sol.Eng.F&A' },
      { value: '3750010103', text: 'Hyd.MSW.Sol.Eng.SCM' },
    ]);
  });

  it('accepts case-insensitive KOSTL and option keys', () => {
    const body = JSON.stringify([{ KOSTL: [{ VALUE: '3750010199', TEXT: 'Shared Services' }] }]);
    expect(normalizeFunctionalLocationF4Options(body, 'kostl')).toEqual([
      { value: '3750010199', text: 'Shared Services' },
    ]);
  });

  it('extracts non-empty ARBPL values and descriptions in SAP order', () => {
    expect(normalizeFunctionalLocationF4Options(suppliedResponse, 'arbpl')).toEqual([
      { value: '3750EL', text: 'Electrical Department' },
    ]);
  });

  it('accepts case-insensitive ARBPL and option keys', () => {
    const body = JSON.stringify([{ ARBPL: [{ VALUE: 'MECH01', TEXT: 'Mechanical Department' }] }]);
    expect(normalizeFunctionalLocationF4Options(body, 'arbpl')).toEqual([
      { value: 'MECH01', text: 'Mechanical Department' },
    ]);
  });

  it('extracts non-empty INGRP values and descriptions in SAP order', () => {
    expect(normalizeFunctionalLocationF4Options(suppliedResponse, 'ingrp')).toEqual([
      { value: '001', text: 'Others' },
    ]);
  });

  it('accepts case-insensitive INGRP and option keys', () => {
    const body = JSON.stringify([{ INGRP: [{ VALUE: '002', TEXT: 'Mechanical Planning' }] }]);
    expect(normalizeFunctionalLocationF4Options(body, 'ingrp')).toEqual([
      { value: '002', text: 'Mechanical Planning' },
    ]);
  });

  it('accepts case-insensitive ABCKZ and option keys', () => {
    const body = JSON.stringify([{ ABCKZ: [{ VALUE: '3', TEXT: 'Low' }] }]);
    expect(normalizeFunctionalLocationF4Options(body, 'abckz')).toEqual([
      { value: '3', text: 'Low' },
    ]);
  });

  it('accepts case-insensitive field and option keys', () => {
    const body = JSON.stringify([{ EQART: [{ VALUE: 'PUMP', TEXT: 'Pump' }] }]);
    expect(normalizeFunctionalLocationF4Options(body)).toEqual([{ value: 'PUMP', text: 'Pump' }]);
  });

  it('accepts standard wrapped response formats', () => {
    const body = JSON.stringify({ d: { results: [{ eqart: [{ value: 'FAN', text: 'Fan' }] }] } });
    expect(normalizeFunctionalLocationF4Options(body)).toEqual([{ value: 'FAN', text: 'Fan' }]);
  });

  it('filters malformed options without adding fallback data', () => {
    const body = JSON.stringify([{ eqart: [null, {}, { value: '', text: 'Blank' }, { value: 'AC' }] }]);
    expect(normalizeFunctionalLocationF4Options(body)).toEqual([{ value: 'AC', text: '' }]);
    expect(normalizeFunctionalLocationF4Options(JSON.stringify([{ fltyp: [] }]))).toEqual([]);
  });

  it('rejects invalid JSON', () => {
    expect(() => normalizeFunctionalLocationF4Options('{invalid')).toThrow('invalid JSON');
  });
});
import { normalizeFunctionalLocationF4Options as parseEqunr } from '@/lib/sapFunctionalLocationF4';
describe('Equipment F4 (code/text shape)', () => {
  it('reads code keys, trims padding and skips blanks', () => {
    const body = JSON.stringify({ EQUNR: [{ Code: '1561    ', TEXT: 'SPARE PARTS' }, { code: '  ', text: 'x' }, { code: '200000 ', text: 'PUMP KSB' }] });
    expect(parseEqunr(body, 'equnr')).toEqual([{ value: '1561', text: 'SPARE PARTS' }, { value: '200000', text: 'PUMP KSB' }]);
  });
});

describe('Notification Type F4 (qmart code/text shape)', () => {
  it('extracts QMART codes and texts in SAP order, keeping blank-text codes', () => {
    const body = JSON.stringify({
      qmart: [
        { code: '$$', text: 'SAP Notification' },
        { code: 'M1', text: 'Maintenance Request' },
        { code: 'M2', text: 'Breakdown Report' },
        { code: 'E1', text: '' },
      ],
    });
    expect(normalizeFunctionalLocationF4Options(body, 'qmart')).toEqual([
      { value: '$$', text: 'SAP Notification' },
      { value: 'M1', text: 'Maintenance Request' },
      { value: 'M2', text: 'Breakdown Report' },
      { value: 'E1', text: '' },
    ]);
  });

  it('accepts case-insensitive QMART and option keys', () => {
    const body = JSON.stringify([{ QMART: [{ CODE: 'R1', TEXT: 'RSPL-Corrective Noti' }] }]);
    expect(normalizeFunctionalLocationF4Options(body, 'qmart')).toEqual([
      { value: 'R1', text: 'RSPL-Corrective Noti' },
    ]);
  });
});
