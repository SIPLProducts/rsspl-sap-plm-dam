import { describe, expect, it } from 'vitest';
import { gatePassScreenAccess } from './gatePassScreens';
import { sapScreenAccess } from './roles';

describe('Gate Pass screen permissions', () => {
  it('allows one approval stage without granting other stages or actions', () => {
    const sap = { roles: ['STORE'], activities: ['GATE_PASS_RETURNABLE_STORE_INCHARGE'] };
    expect(sapScreenAccess('/gate-pass/returnable/store-incharge', sap)).toBe(true);
    expect(sapScreenAccess('/gate-pass/returnable', sap)).toBe(true);
    for (const a of ['create', 'change', 'display', 'report', 'plant-scm-head', 'plant-head']) expect(sapScreenAccess(`/gate-pass/returnable/${a}`, sap)).toBe(false);
  });
  it('keeps returnable and non-returnable separate', () => {
    expect(gatePassScreenAccess('/gate-pass/non-returnable/plant-head', ['GATE_PASS_RETURNABLE_PLANT_HEAD'])).toBe(false);
    expect(gatePassScreenAccess('/gate-pass/non-returnable/plant-head', ['GATE_PASS_NON_RETURNABLE_PLANT_HEAD'])).toBe(true);
  });
  it('does not grant actions from a dashboard-only permission; admin keeps all', () => {
    expect(gatePassScreenAccess('/gate-pass/returnable/create', ['GATE_PASS_RETURNABLE'])).toBe(false);
    expect(sapScreenAccess('/gate-pass/non-returnable/plant-head', { roles: ['ADMIN'], activities: [] })).toBe(true);
  });
});
