import { describe, expect, it } from 'vitest';
import {
  ORDER_CONFIRMATION_SAMPLE_PAYLOAD,
  buildOrderConfirmationPayload,
  formatOrderConfirmationMassFetchSuccessMessage,
  getSapOrderConfirmationBusinessResult,
  parseMassFetchResponse,
} from '@/lib/sapOrderConfirmation';

describe('Order Confirmation SAP create contract', () => {
  it('builds the exact configured payload and overlays current form values', () => {
    const config = { bodyTemplate: JSON.stringify(ORDER_CONFIRMATION_SAMPLE_PAYLOAD), bodyRootKey: '' };
    const payload = buildOrderConfirmationPayload(config, {
      ...ORDER_CONFIRMATION_SAMPLE_PAYLOAD,
      AUFNRD: '250000000099',
      ACT_WORK: '2.5',
      ISDD: '2026-09-27',
      IEDD: '2026-09-28',
    });

    expect(Object.keys(payload)).toEqual([...Object.keys(ORDER_CONFIRMATION_SAMPLE_PAYLOAD), 'ZUSER_ID']);
    expect(payload).toMatchObject({
      AUFNRD: '250000000099',
      PLANT: '3750',
      WORK_CNTR: '3750OP',
      ACT_WORK: 2.5,
      UN_WORK: 'HR',
      ISDD: '20260927',
      IEDD: '20260928',
    });
  });

  it('keeps configured values for fields not exposed by the screen', () => {
    const template = { ...ORDER_CONFIRMATION_SAMPLE_PAYLOAD, PLANT: '3000', WORK_CNTR: '3000ME', PERS_NO: '1001' };
    const payload = buildOrderConfirmationPayload({ bodyTemplate: JSON.stringify(template), bodyRootKey: '' }, {
      AUFNRD: '250000000123',
      VORNR: '0040',
    });

    expect(payload).toMatchObject({
      AUFNRD: '250000000123',
      VORNR: '0040',
      PLANT: '3000',
      WORK_CNTR: '3000ME',
      PERS_NO: '1001',
    });
  });

  it('submits edits for every field in the configured Create payload', () => {
    const edited = Object.fromEntries(
      Object.keys(ORDER_CONFIRMATION_SAMPLE_PAYLOAD).map((key, index) => [key, `edited-${index}`]),
    );
    edited.ACT_WORK = '3.75';
    edited.POSTG_DATE = '2026-10-01';
    edited.ISDD = '2026-10-02';
    edited.IEDD = '2026-10-03';

    const payload = buildOrderConfirmationPayload(
      { bodyTemplate: JSON.stringify(ORDER_CONFIRMATION_SAMPLE_PAYLOAD), bodyRootKey: '' },
      edited,
    );

    expect(Object.keys(payload)).toEqual([...Object.keys(ORDER_CONFIRMATION_SAMPLE_PAYLOAD), 'ZUSER_ID']);
    expect(payload).toMatchObject({
      PLANT: edited.PLANT,
      WORK_CNTR: edited.WORK_CNTR,
      PERS_NO: edited.PERS_NO,
      POSTG_DATE: '20261001',
      ACT_WORK: 3.75,
      LEKNW: edited.LEKNW,
      BEMOT: edited.BEMOT,
      AUSOR: edited.AUSOR,
      OFMNW_2: edited.OFMNW_2,
      ISDD: '20261002',
      ISDZ: edited.ISDZ,
      IEDD: '20261003',
      IEDZ: edited.IEDZ,
      GRUND: edited.GRUND,
    });
  });

  it('reads the supplied SAP response dynamically', () => {
    expect(getSapOrderConfirmationBusinessResult([{
      MSGTXT: 'Confirmation of order 250000000002 saved successfully',
      NUMBER: '200',
      STATUS: 'TRUE',
    }])).toEqual({
      message: 'Confirmation of order 250000000002 saved successfully',
      number: '200',
      status: 'TRUE',
      failed: false,
      success: true,
    });
  });

  it('does not stringify Mass Fetch rows and formats an order-based fetch message', () => {
    const rows = [{ ORDER: '210000000444', OPERATION: '0010' }, { ORDER: '210000000444', OPERATION: '0020' }];
    expect(getSapOrderConfirmationBusinessResult(rows)).toMatchObject({ message: '', failed: false });
    expect(formatOrderConfirmationMassFetchSuccessMessage({ ACTION: 'MASS_FETCH', ORDER: '210000000444' }))
      .toBe('Order 210000000444 details fetched successfully');
  });

  it('unwraps proxy response bodies and surfaces SAP failures', () => {
    expect(getSapOrderConfirmationBusinessResult({
      status: 200,
      body: JSON.stringify([{ MSGTXT: 'Confirmation failed', NUMBER: '400', STATUS: 'FALSE' }]),
    })).toMatchObject({
      message: 'Confirmation failed',
      number: '400',
      status: 'FALSE',
      failed: true,
      success: false,
    });
  });
});

describe('Order Confirmation Mass Fetch response messages', () => {
  it('does not turn a message-only closed-order reply into an operation row', () => {
    expect(parseMassFetchResponse(JSON.stringify([{ MSGTXT: 'Order 210000000402 is closed', NUMBER: '001' }]))).toBeNull();
  });

  it('keeps real operation rows when a reply also contains a message-only row', () => {
    const result = parseMassFetchResponse([
      { MSGTXT: 'Order 210000000402 is closed', NUMBER: '001' },
      { ORDER: '210000000402', OPERATION: '0010', OPERATION_SHORT_TEXT: 'Inspect pump' },
    ]);
    expect(result?.OPERATIONS).toHaveLength(1);
    expect(result?.OPERATIONS[0]).toMatchObject({ ORDER: '210000000402', OPERATION: '0010', ACTIVITY: '0010' });
  });
});

it('rejects the exact closed-order Mass Fetch reply despite empty operation and zero counters', () => {
  expect(parseMassFetchResponse([{ MSGTXT: 'Order 210000000402 is closed', NUMBER: '001', STATUS: 'FALSE', ORDER: '210000000402', OPERATION: '', CONFIRMATION: 0, CONFIRMATION_COUNTER: 0 }])).toBeNull();
});
