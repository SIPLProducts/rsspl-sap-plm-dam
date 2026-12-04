import { describe, it, expect } from 'vitest';
import { normalizeWorkOrderEquipmentResponse } from '@/lib/sapWorkOrderEquipmentFetch';
import { applyEquipmentPlantToOperations } from '@/lib/workOrderOperationWorkCenter';

const reply = [{ TPLNR: '3750-RDFPIT', TPLNR_DESCRIPTION: 'RDF PIT AREA', EQUNR_DESCRIPTION: 'RDF CRANE4', ARBPL: '3750OP', INGRP: 'OPR', IWERK: '3750', WERKS: '3750', VAWRK: '3750' }];

describe('Equipment Fetch In Work Order reply', () => {
  it('reads all eight SAP fields', () => {
    expect(normalizeWorkOrderEquipmentResponse(reply)).toEqual({ TPLNR: '3750-RDFPIT', TPLNR_DESCRIPTION: 'RDF PIT AREA', EQUNR_DESCRIPTION: 'RDF CRANE4', ARBPL: '3750OP', INGRP: 'OPR', IWERK: '3750', WERKS: '3750', VAWRK: '3750' });
  });
  it('WERKS fills only blank operation plants', () => {
    const rows = applyEquipmentPlantToOperations([{ WERKS: '' }, { WERKS: '1000' }], '3750');
    expect(rows).toEqual([{ WERKS: '3750' }, { WERKS: '1000' }]);
    expect(applyEquipmentPlantToOperations([{ WERKS: '1000' }], '3750')).toBeNull();
  });
});
