import { describe, it, expect } from 'vitest';
import { NOTIFICATION_TYPE_OPTIONS } from '@/lib/notificationTypes';

describe('Notification Type options', () => {
  it('are exactly R1–R6 with the agreed descriptions', () => {
    expect(NOTIFICATION_TYPE_OPTIONS).toEqual([
      { value: 'R1', text: 'Corrective Notification' },
      { value: 'R2', text: 'Breakdown Notification' },
      { value: 'R3', text: 'Preventive Notification' },
      { value: 'R4', text: 'Calibration Notification' },
      { value: 'R5', text: 'Planned Shutdown Notification' },
      { value: 'R6', text: 'Condition Based Notification' },
    ]);
  });
});
