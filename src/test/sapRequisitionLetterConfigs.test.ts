import { describe, it, expect } from 'vitest';
import { REQUISITION_LETTER_CONFIGS, missingRequisitionLetterConfigs } from '@/lib/sapRequisitionLetterConfigs';

describe('Requisition Letter API configs', () => {
  it('defines the 7 RL APIs with documented methods and paths', () => {
    const map = Object.fromEntries(REQUISITION_LETTER_CONFIGS.map(c => [c.name, `${c.method} ${c.endpointPath}`]));
    const rl = '/dam_form_apis/req_letter/rgp?sap-client=300';
    expect(map).toEqual({
      'RL Create': `POST ${rl}`, 'RL Approve': `POST ${rl}`, 'RL Reject': `POST ${rl}`, 'RL Revoke': `POST ${rl}`,
      'RL Change': `POST ${rl}`, 'RL Display': `GET ${rl}`,
      'RL Report': 'POST /dam_form_apis/rl_report/report?sap-client=300',
    });
    expect(REQUISITION_LETTER_CONFIGS.every(c => c.password === '')).toBe(true);
  });

  it('only seeds configs that are missing by name', () => {
    expect(missingRequisitionLetterConfigs([])).toHaveLength(7);
    expect(missingRequisitionLetterConfigs([{ name: 'rl create' }, { name: 'RL Report' }]).map(c => c.name))
      .not.toContain('RL Create');
    expect(missingRequisitionLetterConfigs(REQUISITION_LETTER_CONFIGS)).toHaveLength(0);
  });
});
