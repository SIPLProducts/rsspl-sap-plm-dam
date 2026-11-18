import { describe, it, expect } from 'vitest';
import { canActOnStage, emptyHistory, emptyRows, hasReturnDate, validateGatePass, findGatePassConfig, submitGatePassAction, GATE_PASS_CONFIGS, missingGatePassConfigs, type GatePassForm } from '@/lib/gatePass';

const form = (o: Partial<GatePassForm> = {}): GatePassForm => ({ gpNo: '', rlNo: '1000000005', plant: '3750', plantName: 'X', date: '2026-11-17', department: 'IT Department', order: '', po: '', address: 'Vendor', vehicle: 'TS09AB1234', purpose: 'Repair', returnDate: '2026-12-01', preparedBy: 'Ravi', ...o });
const rows = () => { const r = emptyRows(); r[0] = { code: '', desc: 'Motor', uom: 'EA', qty: '2', remarks: '' }; return r; };

describe('gate pass rules', () => {
  it('only RGP needs an Expected Date of Return', () => {
    expect(hasReturnDate('RGP')).toBe(true);
    expect(hasReturnDate('NRGP')).toBe(false);
    expect(validateGatePass('RGP', form({ returnDate: '' }), rows())).toContain('Expected Date of Return is required.');
    expect(validateGatePass('NRGP', form({ returnDate: '' }), rows())).toEqual([]);
  });
  it('enforces sheet field lengths', () => {
    expect(validateGatePass('NRGP', form({ vehicle: 'A'.repeat(11) }), rows())).toContain('Vehicle No. allows at most 10 characters.');
    expect(validateGatePass('NRGP', form({ address: 'A'.repeat(61) }), rows())).toContain('Sending To allows at most 60 characters.');
    expect(validateGatePass('NRGP', form({ purpose: 'A'.repeat(41) }), rows())).toContain('Purpose allows at most 40 characters.');
    expect(validateGatePass('NRGP', form({ preparedBy: 'A'.repeat(21) }), rows())).toContain('Prepared By allows at most 20 characters.');
  });
  it('approvals run Store Incharge then Plant SCM Head then Plant Head', () => {
    const h = emptyHistory();
    expect(canActOnStage(h, 'store-incharge')).toBe(true);
    expect(canActOnStage(h, 'plant-scm-head')).toBe(false);
    h['store-incharge'].decision = 'approved';
    expect(canActOnStage(h, 'plant-scm-head')).toBe(true);
    expect(canActOnStage(h, 'plant-head')).toBe(false);
    h['plant-scm-head'].decision = 'rejected';
    expect(canActOnStage(h, 'plant-head')).toBe(false);
  });
  it('never succeeds without a configured API', async () => {
    expect(findGatePassConfig('RGP', 'Create', [])).toBeNull();
    expect((await submitGatePassAction('RGP', 'Create')).ok).toBe(false);
    expect(GATE_PASS_CONFIGS.filter(c => !c.name.endsWith('Report')).every(c => c.status === 'Inactive' && c.endpointPath === '')).toBe(true);
    expect(missingGatePassConfigs([{ name: 'Gate Pass RGP Create' }])).toHaveLength(GATE_PASS_CONFIGS.length - 1);
  });
});
