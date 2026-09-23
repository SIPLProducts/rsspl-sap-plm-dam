import { describe, expect, it } from 'vitest';
import {
  buildCreateWorkCenterPayload,
  CREATE_WORK_CENTER_HEADER_KEYS,
  CREATE_WORK_CENTER_ITEM_KEYS,
  CREATE_WORK_CENTER_SAMPLE_PAYLOAD,
  getCreateWorkCenterResult,
} from '@/lib/sapWorkCenterCreate';

describe('Create Work Center SAP contract', () => {
  it('builds the exact 8-header and 24-item payload with supplied key casing', () => {
    const { items, ...header } = CREATE_WORK_CENTER_SAMPLE_PAYLOAD;
    const payload = buildCreateWorkCenterPayload(header, items);

    expect(Object.keys(payload).filter(key => key !== 'items')).toEqual([...CREATE_WORK_CENTER_HEADER_KEYS]);
    expect(Object.keys(payload.items[0] ?? {})).toEqual([...CREATE_WORK_CENTER_ITEM_KEYS]);
    expect(payload).toEqual(CREATE_WORK_CENTER_SAMPLE_PAYLOAD);
    expect(payload.items[0]).toHaveProperty('planr', '001');
    expect(payload.items[0]).not.toHaveProperty('PLANR');
  });

  it('normalizes date input while preserving SAP time strings', () => {
    const payload = buildCreateWorkCenterPayload(
      { arbpl: 'WC-1', werks: '3750' },
      [{ begda: '2026-08-27', endda: '99991208', begzt: '010', endzt: '23:59:59' }],
    );

    expect(payload.items[0]).toMatchObject({
      begda: '20260827',
      endda: '99991208',
      begzt: '010',
      endzt: '23:59:59',
    });
  });

  it('accepts the supplied successful response', () => {
    expect(getCreateWorkCenterResult([{
      MSGV1: '3750EL22',
      MSGV2: '',
      MSGTXT: 'Work Center 3750EL22 Created Successfully',
      NUMBER: '200',
    }])).toMatchObject({
      success: true,
      failed: false,
      workCenter: '3750EL22',
      number: '200',
    });
  });

  it('returns SAP business failures without hiding their message', () => {
    expect(getCreateWorkCenterResult([{
      MSGV1: '3750EL22',
      MSGV2: '',
      MSGTXT: 'Work Center 3750EL22 not created: invalid plant',
      NUMBER: '400',
    }])).toMatchObject({
      success: false,
      failed: true,
      message: 'Work Center 3750EL22 not created: invalid plant',
      number: '400',
    });
  });
});