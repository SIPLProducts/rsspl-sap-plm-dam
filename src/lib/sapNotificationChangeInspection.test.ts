import { describe, it, expect } from 'vitest';
import { shapeChangeNotificationPayload } from './sapNotificationChange';

const tpl = { QMNUM: '', inspk: 'TECHNICAL INSPECTOR', datan: '20261203' };
const shape = (change: Record<string, unknown>) =>
  (shapeChangeNotificationPayload({ CHANGE: change }, tpl) as any).CHANGE ?? shapeChangeNotificationPayload({ CHANGE: change }, tpl);

describe('Change Notification inspk/datan', () => {
  it('typed value wins over live uppercase copy', () => {
    const out = shape({ QMNUM: '633', INSPK: 'OLDUSER', DATAN: '20250101', inspk: 'vinaykumara', datan: '2026-12-04' });
    expect(out.inspk).toBe('vinaykumara');
    expect(out.datan).toBe('20261204');
  });
  it('cleared value sends blank, not old SAP value', () => {
    const out = shape({ QMNUM: '633', INSPK: 'OLDUSER', DATAN: '20250101', inspk: '', datan: '' });
    expect(out.inspk).toBe('');
    expect(out.datan).toBe('');
  });
  it('inspk capped at 12 characters', () => {
    expect(shape({ QMNUM: '633', inspk: 'ABCDEFGHIJKLMNOP' }).inspk).toBe('ABCDEFGHIJKL');
  });
});
