import { describe, expect, it } from 'vitest';
import {
  buildChangeWorkCenterPayload,
  CHANGE_WORK_CENTER_HEADER_KEYS,
  CHANGE_WORK_CENTER_ITEM_KEYS,
  CHANGE_WORK_CENTER_SAMPLE_PAYLOAD,
  CHANGE_WORK_CENTER_SAMPLE_RESPONSE,
  getChangeWorkCenterResult,
} from '@/lib/sapWorkCenterChange';

describe('Change Work Center SAP contract', () => {
  it('builds the exact wrapped 8-header and 24-item payload', () => {
    const { items, ...header } = CHANGE_WORK_CENTER_SAMPLE_PAYLOAD.CHANGE;
    const payload = buildChangeWorkCenterPayload(header, items);

    expect(Object.keys(payload.CHANGE).filter(key => key !== 'items')).toEqual([...CHANGE_WORK_CENTER_HEADER_KEYS]);
    expect(Object.keys(payload.CHANGE.items[0] ?? {})).toEqual([...CHANGE_WORK_CENTER_ITEM_KEYS]);
    expect(payload).toEqual(CHANGE_WORK_CENTER_SAMPLE_PAYLOAD);
  });

  it('normalizes dates while preserving the supplied SAP time strings', () => {
    const payload = buildChangeWorkCenterPayload(
      { arbpl: 'WC-1', werks: '3750' },
      [{ begda: '2026-09-22', endda: '99991208', begzt: '010', endzt: '23:59:59' }],
    );

    expect(payload.CHANGE.items[0]).toMatchObject({
      begda: '20260922', endda: '99991208', begzt: '010', endzt: '23:59:59',
    });
  });

  it('accepts the supplied success response when MSGV1 is empty', () => {
    expect(getChangeWorkCenterResult(CHANGE_WORK_CENTER_SAMPLE_RESPONSE)).toMatchObject({
      success: true,
      failed: false,
      workCenter: '3750EL21',
      number: '200',
      message: 'WORK CENTER 3750EL21 SUCCESSFULLY CHANGED',
    });
  });

  it('preserves SAP business failure details', () => {
    expect(getChangeWorkCenterResult([{
      MSGV1: '', MSGV2: '', MSGTXT: 'WORK CENTER 3750EL21 NOT CHANGED: INVALID PLANT', NUMBER: '400',
    }])).toMatchObject({
      success: false,
      failed: true,
      message: 'WORK CENTER 3750EL21 NOT CHANGED: INVALID PLANT',
      number: '400',
    });
  });
});