import { describe, it, expect } from 'vitest';
import { parsePlantsReply, isPlantF4Config } from './userManagementService';
describe('Plant F4', () => {
  it('parses WERKS/NAME1 rows', () => {
    const r = parsePlantsReply(JSON.stringify([{ WERKS: '0001', NAME1: 'Werk 0001' }, { WERKS: '3000', NAME1: 'HO-Re Sustainability Limited' }]));
    expect(r.plants).toEqual([{ code: '0001', name: 'Werk 0001' }, { code: '3000', name: 'HO-Re Sustainability Limited' }]);
  });
  it('picks the active GET approval address', () => {
    expect(isPlantF4Config({ status: 'Active', method: 'GET', endpointPath: '/pr/pr_attachments/approval?sap-client=300' } as never)).toBe(true);
    expect(isPlantF4Config({ status: 'Active', method: 'POST', endpointPath: '/pr/pr_attachments/approval' } as never)).toBe(false);
  });
});
