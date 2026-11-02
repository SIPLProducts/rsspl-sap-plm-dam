import { describe, it, expect } from 'vitest';
import { buildRlHodActionPayload, findRlHodActionConfig } from '@/lib/sapRlHodAction';
import { REQUISITION_LETTER_CONFIGS } from '@/lib/sapRequisitionLetterConfigs';

const cfgs = REQUISITION_LETTER_CONFIGS.map(c => ({ ...c, status: 'Active' })) as never[];

describe('RL HOD actions', () => {
  it('each action picks its own API', () => {
    expect(findRlHodActionConfig('Approve', cfgs)?.name).toBe('RL Approve');
    expect(findRlHodActionConfig('Reject', cfgs)?.name).toBe('RL Reject');
    expect(findRlHodActionConfig('Revoke', cfgs)?.name).toBe('RL Revoke');
  });
  it('sends the searched RL number, remarks and pass type instead of template samples', () => {
    const c = findRlHodActionConfig('Reject', cfgs)!;
    expect(buildRlHodActionPayload(c, 'Reject', '1000000007', 'Wrong qty', 'NRGP'))
      .toEqual({ action: 'Reject', rl_no: '1000000007', remarks: 'Wrong qty', gp_type: 'NRGP' });
  });
});
