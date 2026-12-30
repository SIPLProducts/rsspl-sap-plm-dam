import { describe, it, expect, vi } from 'vitest';
vi.mock('@/lib/sapConfig', () => ({ getActiveConfigs: () => [], callSapViaProxy: vi.fn()
  .mockResolvedValueOnce({ status: 200, headers: { 'x-csrf-token': 't' }, body: '' })
  .mockResolvedValueOnce({ status: 200, headers: {}, body: JSON.stringify({ STATUS: 'FALSE', MESSAGE: 'Task is already completed.' }) }) }));
import { callCompleteNotificationTask } from '@/lib/sapNotificationTaskComplete';
describe('SAP message only', () => {
  it('shows exactly the message SAP returned on failure', async () => {
    localStorage.setItem('sap_session', JSON.stringify({ user: 'TASK_COMPLETE_TEST' }));
    try {
      const r = await callCompleteNotificationTask({ method: 'PUT' } as never, '120000000055', '1', '2');
      expect(r.success).toBe(false);
      expect(r.message).toBe('Task is already completed.');
    } finally {
      localStorage.removeItem('sap_session');
    }
  });
});
