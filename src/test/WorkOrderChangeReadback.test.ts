import { describe, expect, it } from 'vitest';
import { isTechnicallyCompletedStatus, verifyChangeWorkOrderApplied } from '@/lib/sapWorkOrderChange';

const sent = [{ number: '210000000295', text: 'TEIWE 12345678', priok: '3', gstrp: '20261029' }];
const edits = { header: { KTEXT: 'TEIWE 12345678' } };

describe('Change Work Order readback', () => {
  it('flags SAP "success" when the description reads back unchanged', () => {
    const result = verifyChangeWorkOrderApplied(edits, sent, { KTEXT: 'TEIWE 1234', PRIOK: '' });
    expect(result).toEqual({ applied: false, mismatched: ['KTEXT'] });
  });

  it('confirms success when the description reads back with the new value', () => {
    expect(verifyChangeWorkOrderApplied(edits, sent, [{ KTEXT: 'TEIWE 12345678' }]).applied).toBe(true);
  });

  it('only checks fields the user touched (untouched priority is ignored)', () => {
    expect(verifyChangeWorkOrderApplied(edits, sent, { KTEXT: 'TEIWE 12345678', PRIOK: '' }).applied).toBe(true);
  });

  it('treats SAP date formats as equal', () => {
    expect(verifyChangeWorkOrderApplied({ header: { GSTRP: '2026-10-29' } }, sent, { GSTRP: '2026-10-29' }).applied).toBe(true);
  });

  it('detects TECO in the system status', () => {
    expect(isTechnicallyCompletedStatus('PRC CSER SSAP MANC SETC TECO JBFI')).toBe(true);
    expect(isTechnicallyCompletedStatus('CRTD PRC CSER SSAP MANC')).toBe(false);
  });
});
