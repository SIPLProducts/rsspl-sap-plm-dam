import { format } from 'date-fns';

export interface DateTimeDefaults { date: string; time: string }

export const currentDateTimeDefaults = (now: Date = new Date()): DateTimeDefaults => ({
  date: format(now, 'yyyy-MM-dd'),
  time: format(now, 'HH:mm:ss'),
});

const DATE_KEYS = new Set(['QMDAT', 'STRMN', 'LTRMN', 'AUSVN']);
const TIME_KEYS = new Set(['MZEIT', 'DESSTTIME', 'DESENDTM', 'DESSENDTM', 'STRMLFNTIME', 'AUZTV']);

/** Fill empty start/required date-time keys once each; End of Malfunction keys stay untouched. */
export function applyDateTimeDefaults<T extends Record<string, unknown>>(values: T, d: DateTimeDefaults, done: Set<string>): T {
  let next: T | null = null;
  for (const key of Object.keys(values)) {
    const upper = key.toUpperCase();
    if (done.has(upper)) continue;
    const kind = DATE_KEYS.has(upper) ? 'date' : TIME_KEYS.has(upper) ? 'time' : null;
    if (!kind) continue;
    done.add(upper);
    if (String(values[key] ?? '').trim()) continue;
    next = next ?? { ...values };
    (next as Record<string, unknown>)[key] = d[kind];
  }
  return next ?? values;
}
