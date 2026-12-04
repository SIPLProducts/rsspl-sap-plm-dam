import { describe, it, expect } from 'vitest';
import { shapeChangeNotificationPayload } from './sapNotificationChange';

const configured = { QMNUM: '', qmnam: '', inspk: '', datan: '' };
const shape = (change: Record<string, unknown>) => shapeChangeNotificationPayload({ CHANGE: change }, configured).CHANGE as Record<string, unknown>;

describe('Change Notification reporter and inspection fields', () => {
  it('sends typed Reported By as qmnam even when a blank template copy exists', () => {
    const out = shape({ qmnam: '', QMNAM: 'vinayakumar', QMNUM: '633' });
    expect(out.qmnam).toBe('vinayakumar');
    expect(Object.keys(out).filter(k => k.toLowerCase() === 'qmnam')).toEqual(['qmnam']);
  });
  it('limits inspk to 12 characters', () => {
    expect(shape({ inspk: 'TECHNICAL INSPECTOR' }).inspk).toBe('TECHNICAL IN');
  });
  it('sends datan as YYYYMMDD', () => {
    expect(shape({ datan: '2026-12-03' }).datan).toBe('20261203');
  });
});
