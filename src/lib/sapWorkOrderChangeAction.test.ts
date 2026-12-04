import { describe, it, expect } from 'vitest';
import { markItemAction } from './sapWorkOrderChange';

describe('Change Work Order row action markers', () => {
  const live = { ACTIVITY: '0010', LTXA1: 'Replace bearing', WORKHOURS: '8.0', GSTRP: '20261128' };
  it('leaves an unchanged existing operation blank', () => {
    expect(markItemAction({ OP_ACT: '', ACTIVITY: '10', LTXA1: 'Replace bearing', WORKHOURS: 8, GSTRP: '2026-11-28' }, live).OP_ACT).toBe('');
  });
  it('marks an edited existing operation CHANGE', () => {
    expect(markItemAction({ OP_ACT: '', ACTIVITY: '0010', LTXA1: 'Replace seal', WORKHOURS: 8 }, live).OP_ACT).toBe('CHANGE');
  });
  it('marks a new component CREATE', () => {
    expect(markItemAction({ COM_ACT: '', ITEMNO: '0030' }, undefined).COM_ACT).toBe('CREATE');
  });
  it('honours a COMP_ACT template key', () => {
    expect(markItemAction({ COMP_ACT: '', ITEMNO: '0010', MENGE: 2 }, { ITEMNO: '0010', MENGE: 1 }).COMP_ACT).toBe('CHANGE');
  });
});
