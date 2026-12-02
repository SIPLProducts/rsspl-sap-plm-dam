import { describe, it, expect } from 'vitest';
import { normalizeFunctionalLocationF4Options } from '@/lib/sapFunctionalLocationF4';
import { workOrderF4Field } from '@/components/shared/SapF4PickerButton';

describe('Work Order Planner Group F4', () => {
  it('maps Planner Group keys to the ingrp list', () => {
    expect(workOrderF4Field('INGPR')).toBe('ingrp');
    expect(workOrderF4Field('plngrp')).toBe('ingrp');
  });
  it('reads ingrp code/text and skips blanks', () => {
    const body = JSON.stringify({ ingrp: [{ code: '', text: '' }, { code: 'OPR', text: 'Operations PG' }] });
    expect(normalizeFunctionalLocationF4Options(body, 'ingrp')).toEqual([{ value: 'OPR', text: 'Operations PG' }]);
  });
});
