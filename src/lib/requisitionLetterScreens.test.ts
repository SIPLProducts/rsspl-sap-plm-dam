import { describe, expect, it } from 'vitest';
import { requisitionScreenAccess } from './requisitionLetterScreens';
import { sapScreenAccess } from './roles';

describe('Requisition Letter screen permissions', () => {
  it('allows HOD Actions alone without granting Create, Change, Display or Report', () => {
    const sap = { roles: ['HOD'], activities: ['GATE_PASS_RGP_HOD_ACTIONS'] };
    expect(sapScreenAccess('/gate-pass/rgp/hod-actions', sap)).toBe(true);
    expect(sapScreenAccess('/gate-pass/rgp', sap)).toBe(true);
    for (const action of ['create', 'change', 'display', 'report']) expect(sapScreenAccess(`/gate-pass/rgp/${action}`, sap)).toBe(false);
  });
  it('keeps returnable and non-returnable permissions separate', () => {
    expect(requisitionScreenAccess('/gate-pass/nrgp/hod-actions', ['GATE_PASS_RGP_HOD_ACTIONS'])).toBe(false);
    expect(requisitionScreenAccess('/gate-pass/nrgp/hod-actions', ['GATE_PASS_NRGP_HOD_ACTIONS'])).toBe(true);
  });
  it('does not grant action screens from a dashboard-only permission', () => {
    expect(requisitionScreenAccess('/gate-pass/rgp', ['GATE_PASS_RGP'])).toBe(true);
    expect(requisitionScreenAccess('/gate-pass/rgp/hod-actions', ['GATE_PASS_RGP'])).toBe(false);
  });
  it('preserves admin access and unrelated module access', () => {
    expect(sapScreenAccess('/gate-pass/nrgp/create', { roles: ['ADMIN'], activities: [] })).toBe(true);
    expect(sapScreenAccess('/notifications/create', { roles: ['USER'], activities: ['NOTIFICATIONS'] })).toBe(true);
  });
});