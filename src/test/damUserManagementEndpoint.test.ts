import { describe, it, expect, vi, beforeEach } from 'vitest';
const mocks = vi.hoisted(() => ({ configs: [] as any[], call: vi.fn() }));
vi.mock('@/lib/sapConfig', () => ({
  fetchSapConfigs: vi.fn(), fetchSapSystems: vi.fn(), fetchMiddlewareSettings: vi.fn(),
  loadSapConfigs: () => mocks.configs, callSapViaProxy: mocks.call,
}));
import { createUser, fetchUsers, createRole, isCreateUserConfig, isDisplayUserConfig, isCreateRoleConfig } from '@/lib/userManagementService';

beforeEach(() => {
  mocks.configs = [];
  mocks.call.mockReset().mockResolvedValue({ status: 200, body: '{"STATUS":"TRUE"}' });
});
describe('Dedicated DAM User Management endpoint', () => {
  for (const [method, matches, run] of [
    ['POST', isCreateUserConfig, () => createUser({ CREATE: {} } as never)],
    ['GET', isDisplayUserConfig, () => fetchUsers()],
    ['PUT', isCreateRoleConfig, () => createRole({ CREATE: {} } as never)],
  ] as const) {
    it(`${method} recognizes DAM and prefers it over legacy PR without retrying`, async () => {
      const dam = { id: 'dam', status: 'Active', method, endpointPath: '/dam/login/login?sap-client=300' };
      const pr = { ...dam, id: 'pr', endpointPath: '/pr/login/login' };
      expect(matches(dam as never)).toBe(true);
      expect(matches(pr as never)).toBe(true);
      expect(matches({ ...dam, status: 'Inactive' } as never)).toBe(false);
      expect(matches({ ...dam, endpointPath: '/dam/login/login-extra' } as never)).toBe(false);
      mocks.configs = [pr, dam];
      mocks.call.mockResolvedValue({ status: 401, body: '{"STATUS":"FALSE"}' });
      await run();
      expect(mocks.call).toHaveBeenCalledTimes(1);
      expect(mocks.call.mock.calls[0][0].endpointPath).toBe('/dam/login/login?sap-client=300');
    });
  }
});
