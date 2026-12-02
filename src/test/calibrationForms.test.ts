import { describe, it, expect } from 'vitest';
import { CALIBRATION_FORMS, CALIBRATION_ORDER_TYPE, CAL_ACCURACY, CAL_ENV } from '@/lib/calibrationForms';

describe('calibration forms', () => {
  it('has six print forms', () => expect(CALIBRATION_FORMS).toHaveLength(6));
  it('order type is fixed ZM04', () => expect(CALIBRATION_ORDER_TYPE).toBe('ZM04'));
  it('hardcodes accuracy and environment', () => {
    expect(CAL_ACCURACY).toBe('As Per manual');
    expect(CAL_ENV).toEqual({ temperature: '25±8', humidity: '30 to80' });
  });
});
