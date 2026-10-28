import { describe, expect, it } from 'vitest';
import { isoToSapDate, sapDateToIso, normalizeSapTime } from '@/components/shared/SapDateTimeInputs';
import { splitMalfunctionFields } from '@/lib/notificationFieldGroups';

describe('SAP date/time pickers', () => {
  it('shows DD.MM.YYYY while keeping yyyy-mm-dd values', () => {
    expect(isoToSapDate('2026-10-27')).toBe('27.10.2026');
    expect(sapDateToIso('27.10.2026')).toBe('2026-10-27');
    expect(sapDateToIso('31.02.2026')).toBeNull();
  });
  it('normalizes 24-hour HH:MM:SS', () => {
    expect(normalizeSapTime('16:42')).toBe('16:42:00');
    expect(normalizeSapTime('164248')).toBe('16:42:48');
    expect(normalizeSapTime('24:00:00')).toBeNull();
  });
  it('shows each malfunction end field once', () => {
    const f = (key: string, label: string) => ({ key, label, node: null });
    const r = splitMalfunctionFields([f('ENDMLFNDATE', 'End of Malfunction Date'), f('ENDMLFENDATE', 'End of Malfunction Date'), f('ENDMLFNTIME', 'End of Malfunction Time'), f('STRMLFNTIME', 'Start of Malfunction Time')]);
    expect(r.endDate.map(x => x.key)).toEqual(['ENDMLFENDATE']);
    expect(r.endTime.map(x => x.key)).toEqual(['ENDMLFNTIME']);
    expect(r.start.map(x => x.key)).toEqual(['STRMLFNTIME']);
  });
});
