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
  it('sends the supplied rejection contract without the old REMARKS key', () => {
    expect(buildRlHodActionPayload('Reject', ' 3000000004 ', ' 2001 ', ' Incorrect material details '))
      .toEqual({ ACTION: 'REJECT', RL_NO: '3000000004', WEB_USER: '2001', REJECTION_REMARKS: 'Incorrect material details' });
    expect(JSON.parse(REQUISITION_LETTER_CONFIGS.find(c => c.name === 'RL Reject')?.bodyTemplate || '{}'))
      .toEqual({ ACTION: 'REJECT', RL_NO: '', WEB_USER: '', REJECTION_REMARKS: '' });
  });
  it.each(['Approve', 'Revoke'] as const)('preserves the %s remarks contract', action => {
    expect(buildRlHodActionPayload(action, '1000000012', '1001', ' Existing remarks '))
      .toEqual({ ACTION: action.toUpperCase(), RL_NO: '1000000012', WEB_USER: '1001', REMARKS: 'Existing remarks' });
  });
  it('accepts the supplied NRGP rejection response and preserves its SAP message', () => {
    const response = { RL_NO: '3000000004', GP_TYPE: 'NRGP', STATUS: 'REJECTED', MESSAGES: [
      { FIELD: 'STATUS', TYPE: 'S', MESSAGE: 'Requisition letter was rejected successfully' },
    ] };
    expect(getRlHodActionResult(response, 'Reject', '3000000004', 'NRGP'))
      .toEqual({ success: true, status: 'REJECTED', message: 'Requisition letter was rejected successfully' });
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
