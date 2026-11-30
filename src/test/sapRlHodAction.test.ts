import { describe, it, expect } from 'vitest';
import { buildRlHodActionPayload, findRlHodActionConfig, getRlHodActionResult } from '@/lib/sapRlHodAction';
import { REQUISITION_LETTER_CONFIGS } from '@/lib/sapRequisitionLetterConfigs';

const cfgs = REQUISITION_LETTER_CONFIGS.map(c => ({ ...c, status: 'Active' })) as never[];
const reply = (status: string, type = 'S', gp = 'RGP') => JSON.stringify({ RL_NO: '1000000012', GP_TYPE: gp, STATUS: status, MESSAGES: [{ FIELD: 'STATUS', TYPE: type, MESSAGE: 'done' }] });

describe('RL HOD actions', () => {
  it('each action picks its own API', () => {
    expect(findRlHodActionConfig('Approve', cfgs)?.name).toBe('RL Approve');
    expect(findRlHodActionConfig('Reject', cfgs)?.name).toBe('RL Reject');
    expect(findRlHodActionConfig('Revoke', cfgs)?.name).toBe('RL Revoke');
  });
  it('sends ACTION, RL_NO, WEB_USER and REMARKS', () => {
    expect(buildRlHodActionPayload('Reject', '1000000012', '1001', 'Rejected by HOD'))
      .toEqual({ ACTION: 'REJECT', RL_NO: '1000000012', WEB_USER: '1001', REMARKS: 'Rejected by HOD' });
  });
  it('success needs the expected STATUS and an S message', () => {
    expect(getRlHodActionResult(reply('APPROVED'), 'Approve', '1000000012', 'RGP').success).toBe(true);
    expect(getRlHodActionResult(reply('REJECTED'), 'Reject', '1000000012', 'RGP').success).toBe(true);
    expect(getRlHodActionResult(reply('PENDING'), 'Revoke', '1000000012', 'RGP').success).toBe(true);
    expect(getRlHodActionResult(reply('PENDING'), 'Approve', '1000000012', 'RGP').success).toBe(false);
    expect(getRlHodActionResult(reply('APPROVED', 'E'), 'Approve', '1000000012', 'RGP').success).toBe(false);
  });
  it('rejects a reply for the other letter type', () => {
    expect(getRlHodActionResult(reply('APPROVED', 'S', 'RGP'), 'Approve', '1000000012', 'NRGP').success).toBe(false);
  });
});
