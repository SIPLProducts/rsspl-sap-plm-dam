import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { NotificationWorkspace } from '@/components/shared/NotificationWorkspace';
import { parsePriorityTimingResult } from '@/lib/sapNotificationPriority';

const reply = { STATUS: 'TRUE', REQUIRED_START_TIME: '11:34:50', REQUIRED_END_TIME: '19:34:50' };

describe('priority required times', () => {
  it('shows SAP required start/end times in the Dates card', () => {
    const r = parsePriorityTimingResult(reply);
    if (!r.ok) throw new Error('expected ok');
    render(<NotificationWorkspace fields={{}} dynamicFields={[]} items={null} causes={null} tasks={null} activities={null}
      activeTab="Notification" onTabChange={() => {}} requiredTimes={{ start: r.reqStartTime, end: r.reqEndTime, seq: 1 }} />);
    expect((screen.getByLabelText('Required Start Time (DESSTTIME)') as HTMLInputElement).value).toBe('11:34:50');
    expect((screen.getByLabelText('Required End Time (DESENDTM)') as HTMLInputElement).value).toBe('19:34:50');
  });
});

import { applyPriorityTimes } from '@/lib/sapNotificationPriority';
describe('priority times into configured boxes', () => {
  it('fills empty configured DESSTTIME/DESENDTM with SAP times', () => {
    const r = parsePriorityTimingResult({ STATUS: 'TRUE', REQUIRED_START_TIME: '13:20:10', REQUIRED_END_TIME: '21:20:10' });
    if (!r.ok) throw new Error('expected ok');
    const next = applyPriorityTimes({}, ['QMART', 'dessttime', 'DESENDTM'], r.reqStartTime, r.reqEndTime);
    expect(next.dessttime).toBe('13:20:10');
    expect(next.DESENDTM).toBe('21:20:10');
  });
});
