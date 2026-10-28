import { describe, it, expect } from 'vitest';
import { taskStatusText } from '@/lib/notificationTaskStatus';
describe('taskStatusText', () => {
  it('prefers TASK_STATUS', () => expect(taskStatusText({ TASK_STATUS: 'TSRL', STTXT: 'X' })).toBe('TSRL'));
  it('falls back to SAP status aliases when TASK_STATUS is blank', () => expect(taskStatusText({ TASK_STATUS: '', STTXT: 'TSOS' })).toBe('TSOS'));
  it('does not mutate the row', () => { const row = { STATUS: 'TSCO' }; taskStatusText(row); expect(row).toEqual({ STATUS: 'TSCO' }); });
});
