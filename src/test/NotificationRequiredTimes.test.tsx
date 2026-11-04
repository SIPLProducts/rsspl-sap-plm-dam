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
