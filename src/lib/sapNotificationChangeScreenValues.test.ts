import { describe, expect, it } from 'vitest';
import { blankChangeTemplateShape, buildChangeNotificationPayload, shapeChangeNotificationPayload, withScreenValues } from './sapNotificationChange';

const template = { CHANGE: { QMNUM: '110000000633', QMTXT: 'Update compressor issue', qmnam: 'vinayakumar', inspk: 'TECHNICAL INSPECTOR', datan: '20261203', BUKRS: '', ITEMS: [] } };

const build = (merged: Record<string, unknown>) => {
  const cfg = { bodyTemplate: JSON.stringify(blankChangeTemplateShape(template)) } as never;
  const shaped = shapeChangeNotificationPayload(buildChangeNotificationPayload(cfg, { CHANGE: merged }), template.CHANGE) as Record<string, unknown>;
  return (buildChangeNotificationPayload({ bodyTemplate: JSON.stringify(template) } as never, shaped) as { CHANGE: Record<string, unknown> }).CHANGE;
};

describe('Change Notification screen values', () => {
  const base = { ...(blankChangeTemplateShape(template.CHANGE) as Record<string, unknown>), INSPK: '', DATAN: '', QMNAM: '' };

  it('sends typed Person Responsible even when a blank INSPK copy exists', () => {
    const out = build(withScreenValues(base, { QMNUM: '110000000633', inspk: 'vinaykumara', datan: '2026-12-03', qmnam: 'vinayakumar' }));
    expect(out.inspk).toBe('vinaykumara');
  });

  it('sends typed inspection date as YYYYMMDD even when a blank DATAN copy exists', () => {
    const out = build(withScreenValues(base, { QMNUM: '110000000633', inspk: 'x', datan: '2026-12-03' }));
    expect(out.datan).toBe('20261203');
  });

  it('sends typed Reported By even when a blank QMNAM copy exists', () => {
    const out = build(withScreenValues(base, { QMNUM: '110000000633', qmnam: 'vinayakumar' }));
    expect(out.qmnam).toBe('vinayakumar');
  });

  it('caps Person Responsible at 12 characters', () => {
    const out = build(withScreenValues(base, { QMNUM: '110000000633', inspk: 'TECHNICAL INSPECTOR' }));
    expect(out.inspk).toBe('TECHNICAL IN');
  });
});
