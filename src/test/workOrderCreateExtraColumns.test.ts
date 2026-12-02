import { describe, it, expect } from 'vitest';
import { createExtraColumnKeys } from '@/components/work-orders/workOrderLiveRowValue';
import { OPERATION_COLUMNS, HIDDEN_OPERATION_KEYS } from '@/components/work-orders/workOrderOperationColumns';
import { COMPONENT_COLUMNS, HIDDEN_COMPONENT_KEYS } from '@/components/work-orders/workOrderComponentColumns';

const body = { CHANGE: {
  OPERATIONS: [{ OP_ACT: '', ACTIVITY: '', ARBPL: '', VSTTXT: '', LARNT: '', MATKL: '', EKGRP: '', PREIS: '' }],
  COMPONENTS: [{ COM_ACT: '', ITEMNO: '', MATNR: '', BDTER: '', SPECIAL_STOCK: '', RSNUM: '', BANFN: '' }],
} };

describe('Create screen extra columns', () => {
  it('adds operation fields from the Change template that fixed columns miss', () => {
    expect(createExtraColumnKeys(body, 'OPERATIONS', OPERATION_COLUMNS.flatMap(c => c.aliases), HIDDEN_OPERATION_KEYS)).toEqual(['LARNT', 'MATKL', 'EKGRP', 'PREIS']);
  });
  it('adds component fields, skipping hidden and flag keys', () => {
    expect(createExtraColumnKeys(body, 'COMPONENTS', COMPONENT_COLUMNS.flatMap(c => c.aliases), HIDDEN_COMPONENT_KEYS)).toEqual(['SPECIAL_STOCK', 'RSNUM', 'BANFN']);
  });
});
