import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildCreateNotificationPayload, callCreateNotification, extractCreatedNotificationNumber, getSapCreateNotificationBusinessResult, selectCreateNotificationConfig, validateCreateNotificationPayload, redactNotificationCreateResponse } from '@/lib/sapNotificationCreate';
import { screenValues } from '@/lib/notificationFieldGroups';
import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

const template = {
  QMART: 'R1', QMTXT: '', DOWNTIME: '', DESSTTIME: '', ENDMLFNDATE: '',
  ITEMS: [{ QLFDPOS: '0001', FETXT: '', SAP_ONLY: 'keep' }],
  CAUSE: [{ CAUSETEXT: '', CAUSE_CODE: '' }],
  TASK: [{ TASK_SORT_NO: '0001', TASK_TEXT: '' }],
  ACTIVITY: [{ ITEM_SORT_NO: '0001', ACTTEXT: '' }],
};
const config = { bodyTemplate: JSON.stringify(template), bodyRootKey: '' };
beforeEach(() => localStorage.setItem('sap_session', JSON.stringify({ user: 'CREATE_TEST_USER' })));
afterEach(() => localStorage.removeItem('sap_session'));

describe('Create Notification SAP contract', () => {
  it('recognizes the supplied API Settings success shape without relying on message matching', () => {
    expect(getSapCreateNotificationBusinessResult({ STATUS: 'TRUE', MESSAGE: 'Notification 110000000449 created successfully.', NOTIFICATION_NUMBER: '110000000449', NOTIFICATION_STATUS: 'OSNO, OSTS', REPORTED_BY: '', USER_RESPONSIBLE: '' })).toMatchObject({ success: true, number: '110000000449', notificationStatus: 'OSNO, OSTS', reason: '' });
  });

  it.each([
    { status: true, notificationNumber: '123', notificationStatus: 'OSNO', message: 'Created.' },
    { d: { results: [{ STATUS: 'TRUE', NOTIFICATION_NUMBER: '123' }] } },
    { data: { status: 'TRUE', notificationNumber: '123' } },
    { value: [{ status: true, notification_number: '123' }] },
  ])('recognizes explicit creation results in supported shapes', response => {
    expect(getSapCreateNotificationBusinessResult(response)).toMatchObject({ success: true, number: '123' });
  });

  it.each(['FETCH', 'CHANGE', 'COMPLETE', 'TASK_RELEASE'])('rejects a %s result even with success and a number', ACTION => {
    expect(getSapCreateNotificationBusinessResult({ STATUS: 'TRUE', NOTIFICATION_NUMBER: '123', ACTION })).toMatchObject({ success: false, reason: 'SAP returned a lookup or a non-Create action result.' });
  });

  it('does not search item/task collections for creation results', () => {
    expect(getSapCreateNotificationBusinessResult({ task: [{ status: true, notificationNumber: '123' }] }).success).toBe(false);
  });

  it('rejects conflicting response rows, aliases and message IDs', () => {
    for (const response of [
      [{ STATUS: 'TRUE', NOTIFICATION_NUMBER: '123' }, { STATUS: 'TRUE', NOTIFICATION_NUMBER: '124' }],
      { STATUS: 'TRUE', NOTIFICATION_NUMBER: '123', notificationNumber: '124' },
      { STATUS: 'TRUE', NOTIFICATION_NUMBER: '123', MESSAGE: 'Notification 124 created successfully.' },
    ]) expect(getSapCreateNotificationBusinessResult(response)).toMatchObject({ success: false, reason: 'SAP returned conflicting notification numbers.' });
    expect(getSapCreateNotificationBusinessResult([{ STATUS: 'TRUE', NOTIFICATION_NUMBER: '123' }, { STATUS: 'TRUE', NOTIFICATION_NUMBER: '000123' }]).success).toBe(true);
  });

  it('redacts nested credentials and shows unparseable response text only after redaction', () => {
    const text = redactNotificationCreateResponse({ data: [{ password: 'hidden-value', message: 'Bearer sample-secret', cookie: 'session-cookie', api_key: 'private-key' }], authorization: 'private-auth' });
    for (const secret of ['hidden-value', 'sample-secret', 'session-cookie', 'private-key', 'private-auth']) expect(text).not.toContain(secret);
    const raw = redactNotificationCreateResponse('Short dump token=abc123 Bearer xyz.987');
    expect(raw).toMatch(/non-JSON text reply/);
    expect(raw).not.toContain('abc123');
    expect(raw).not.toContain('xyz.987');
  });

  it('preserves configured keys and casing while overlaying all nested screen values', () => {
    const payload = buildCreateNotificationPayload(config, {
      qmart: 'R6', QMTXT: 'Compressor issue', DOWNTIME: '4', DESSTTIME: '08:00:00', ENDMLFNDATE: '2026-09-29',
      ITEMS: [{ QLFDPOS: '0002', FETXT: 'Filter' }],
      CAUSE: [{ CAUSETEXT: 'Blocked', CAUSE_CODE: '01' }],
      TASK: [{ TASK_SORT_NO: '0002', TASK_TEXT: 'Inspect' }],
      ACTIVITY: [{ ITEM_SORT_NO: '0002', ACTTEXT: 'Clean' }],
      NOT_CONFIGURED: 'drop',
    }) as Record<string, any>;

    expect(Object.keys(payload)).toEqual([...Object.keys(template), 'ZUSER_ID']);
    expect(payload.QMART).toBe('R6');
    expect(payload.DESSTTIME).toBe('080000');
    expect(payload.ENDMLFNDATE).toBe('20260929');
    expect(payload.ITEMS[0]).toEqual({ QLFDPOS: '0002', FETXT: 'Filter', SAP_ONLY: 'keep' });
    expect(payload.CAUSE[0].CAUSETEXT).toBe('Blocked');
    expect(payload.TASK[0].TASK_TEXT).toBe('Inspect');
    expect(payload.ACTIVITY[0].ACTTEXT).toBe('Clean');
    expect(payload.NOT_CONFIGURED).toBeUndefined();
  });

  it('reads the supplied object response fields', () => {
    const response = { STATUS: 'TRUE', MESSAGE: 'Notification 110000000150 created successfully.', NOTIFICATION_NUMBER: '110000000150', NOTIFICATION_STATUS: 'OSNO', CREATED_BY: 'SARVIINFO4' };
    expect(getSapCreateNotificationBusinessResult(response)).toMatchObject({
      success: true, failed: false, message: response.MESSAGE, number: '110000000150', notificationStatus: 'OSNO', createdBy: 'SARVIINFO4',
    });
    expect(extractCreatedNotificationNumber(response)).toBe('110000000150');
  });

  it('keeps compatibility with the existing array response', () => {
    const response = [{ MSGTXT: 'Notification 10000447 created successfully', NUMBER: '200', STATUS: 'TRUE' }];
    expect(getSapCreateNotificationBusinessResult(response)).toMatchObject({ success: true, failed: false, number: '10000447' });
  });
});

describe('Create confirmation and request safety', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  const requestConfig = {
    id: 'create', name: 'Create Notification', status: 'Active', method: 'POST', bodyRootKey: '',
    bodyTemplate: JSON.stringify({ ACTION: 'CREATE', QMNUM: '', QMART: '', QMTXT: '', MZEIT: '' }),
    baseUrl: 'https://sap.example.test', endpointPath: '/notification', connectionModeUrl: 'https://proxy.example.test',
    timeout: '100', authType: 'None', fields: [],
  } as SapApiConfig;

  it('permits a configured blank QMNUM but blocks an existing number and Change wrappers', () => {
    expect(validateCreateNotificationPayload(requestConfig, { ACTION: 'CREATE', QMNUM: '' })).toBe('');
    expect(validateCreateNotificationPayload(requestConfig, { qmnum: '123' })).not.toBe('');
    expect(validateCreateNotificationPayload(requestConfig, { change: {} })).not.toBe('');
    expect(validateCreateNotificationPayload(requestConfig, { ACTION: 'FETCH' })).not.toBe('');
  });

  it('never selects an F4/technical lookup in place of Create', () => {
    const lookup = { ...requestConfig, name: 'Notification_DAMAGE_F4' };
    expect(selectCreateNotificationConfig([lookup])).toBeUndefined();
    expect(selectCreateNotificationConfig([lookup, requestConfig])).toBe(requestConfig);
  });

  it('keeps blank times blank and formats configured date/time aliases', () => {
    const config = { bodyRootKey: '', bodyTemplate: JSON.stringify({ MZEIT: '', ENDMLFENDATE: '', DESSENDTM: '' }) };
    expect(buildCreateNotificationPayload(config, { MZEIT: '', ENDMLFENDATE: '2026-10-07', DESSENDTM: '13:45' }))
      .toEqual({ MZEIT: '', ENDMLFENDATE: '20261007', DESSENDTM: '134500', ZUSER_ID: 'CREATE_TEST_USER' });
  });

  it.each(['', 'not json', '{}', 'null', '[]', '{"STATUS":"TRUE"}', '{"STATUS":"TRUE","groups":[]}'])('does not confirm ambiguous reply %s', body => {
    expect(getSapCreateNotificationBusinessResult(body).success).toBe(false);
  });

  it('rejects SAP failure even alongside a positive result and rejects Change success', () => {
    expect(getSapCreateNotificationBusinessResult([
      { STATUS: 'TRUE', NOTIFICATION_NUMBER: '123' }, { STATUS: 'FALSE', MESSAGE: 'Work center not found.' },
    ])).toMatchObject({ success: false, failed: true, message: 'Work center not found.' });
    expect(getSapCreateNotificationBusinessResult({ STATUS: 'TRUE', MSGTXT: 'Notification 123 updated successfully.' }).success).toBe(false);
    expect(getSapCreateNotificationBusinessResult({ STATUS: 'TRUE', NOTIFICATION_NUMBER: '000000' }).success).toBe(false);
  });

  it('accepts real boolean status and case-insensitive SAP response keys', () => {
    expect(getSapCreateNotificationBusinessResult({ status: true, notification_number: '123', message: 'Created.' }))
      .toMatchObject({ success: true, number: '123', message: 'Created.' });
  });

  it('unwraps object middleware bodies and submits exactly once on an uncertain failure', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      status: 504, headers: {}, body: { error: 'SAP request timed out' },
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const result = await callCreateNotification(requestConfig, { ACTION: 'CREATE', QMART: 'M1', QMTXT: 'User input' });
    expect(result.status).toBe(504);
    expect(JSON.parse(result.body)).toEqual({ error: 'SAP request timed out' });
    expect(result.business.success).toBe(false);
    // The gateway detection GET is not a Create submission.
    const writes = fetchMock.mock.calls.filter(call => call[1]?.method === 'POST');
    expect(writes).toHaveLength(1);
    const envelope = JSON.parse(writes[0][1].body);
    expect(envelope.body).toMatchObject({ ACTION: 'CREATE', QMNUM: '', QMART: 'M1', QMTXT: 'User input', MZEIT: '' });
  });

  it('unwraps JSON object business replies, but does not confuse a business status with HTTP status', async () => {
    const reply = { STATUS: 'TRUE', NOTIFICATION_NUMBER: '123', MESSAGE: 'Created.' };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: 201, headers: {}, body: reply }))));
    expect((await callCreateNotification(requestConfig, {})).business).toMatchObject({ success: true, number: '123' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ ...reply, status: true }))));
    expect((await callSapViaProxy(requestConfig, {})).status).toBe(200);
  });

  it('bounds browser waiting and reports uncertain timeout without replaying', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn((_url, options: RequestInit) => new Promise((_resolve, reject) => {
      options.signal?.addEventListener('abort', () => reject(new Error('aborted')));
    }));
    vi.stubGlobal('fetch', fetchMock);
    const pending = callCreateNotification(requestConfig, {});
    await vi.advanceTimersByTimeAsync(5300);
    expect(await pending).toMatchObject({ status: 504, business: { success: false } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('surfaces middleware authentication rejection without confirming creation', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Invalid proxy authorization', { status: 401 })));
    expect(await callCreateNotification(requestConfig, {})).toMatchObject({ status: 401, business: { success: false } });
  });
});
describe('Create Notification new request fields', () => {
  it('sends ACTION CREATE, preserves configured new fields, and keeps new row keys', () => {
    const newTemplate = {
      ACTION: '', QMART: '', QMTXT: '', TPLNR: '', EQUNR: '', INGRP: '', IWERK: '', GEWRK: '', SWERK: '',
      MSAUS: '', QMNAM: '', PRIOK: '', USER_RESPONSIBLE: 'CONFIGURED_USER', QMDAT: '', MZEIT: '', STRMN: '', LTRMN: '',
      DESSTTIME: '', DESENDTM: '', AUSVN: '', ENDMLFENDATE: '', STRMLFNTIME: '', ENDMLFNTIME: '',
      LONG_TEXT: 'CONFIGURED LONG TEXT', EFFECT: '2',
      ITEMS: [{ QLFDPOS: '', OTGRP: '', OTEIL: '', ITEM_CODE_TEXT: '', FEGRP: '', FECOD: '', DAMAGE_CODE_TEXT: '', FETXT: '' }],
      CAUSE: [{ ITEM_SORT_NO: '', CAUSE_CODEGRP: '', CAUSE_CODE: '', CAUSE_CODE_TEXT: '' }],
      TASK: [{ TASK_SORT_NO: '', TASK_CODEGRP: '', TASK_CODE: '', TASK_CODE_TEXT: '', TASK_STATUS: '' }],
      ACTIVITY: [{ ITEM_SORT_NO: '', ACT_CODEGRP: '', ACT_CODE: '', ACT_CODE_TEXT: '' }],
    };
    const newConfig = { bodyTemplate: JSON.stringify(newTemplate), bodyRootKey: '' };
    const payload = buildCreateNotificationPayload(newConfig, {
      ACTION: 'CREATE', QMART: 'R1', QMTXT: 'Testing notification creation', EQUNR: '100000004', MSAUS: 'X', PRIOK: '2',
      ITEMS: [{ QLFDPOS: '1', OTGRP: 'COMPRESR', OTEIL: '0001', FEGRP: 'COMPRESR', FECOD: '0001' }],
      CAUSE: [{ ITEM_SORT_NO: '1', CAUSE_CODEGRP: 'COMPRESR', CAUSE_CODE: '0001' }],
      TASK: [{ TASK_SORT_NO: '1', TASK_CODEGRP: 'COMPRESR', TASK_CODE: '0001' }],
      ACTIVITY: [{ ITEM_SORT_NO: '1', ACT_CODEGRP: 'COMPRESR', ACT_CODE: '0001' }],
    }) as Record<string, any>;

    expect(Object.keys(payload)).toEqual([...Object.keys(newTemplate), 'ZUSER_ID']);
    expect(payload.ACTION).toBe('CREATE');
    expect(payload.LONG_TEXT).toBe('CONFIGURED LONG TEXT');
    expect(payload.EFFECT).toBe('2');
    expect(payload.USER_RESPONSIBLE).toBe('CONFIGURED_USER');
    expect(payload.ITEMS[0]).toMatchObject({ QLFDPOS: '1', OTGRP: 'COMPRESR', ITEM_CODE_TEXT: '', DAMAGE_CODE_TEXT: '' });
    expect(payload.CAUSE[0]).toMatchObject({ CAUSE_CODE: '0001', CAUSE_CODE_TEXT: '' });
    expect(payload.TASK[0]).toMatchObject({ TASK_CODE: '0001', TASK_CODE_TEXT: '', TASK_STATUS: '' });
    expect(payload.ACTIVITY[0]).toMatchObject({ ACT_CODE: '0001', ACT_CODE_TEXT: '' });
  });
  it('sends the screen value for the Effect box instead of the saved template sample', () => {
    const effectTemplate = { ACTION: 'CREATE', QMART: '', QMTXT: '', EFFECT: '2', ENDMLFNDATE: '' };
    const effectConfig = { bodyTemplate: JSON.stringify(effectTemplate), bodyRootKey: '' };
    const renderedEffect = [{ key: 'EFFECT', label: 'Effect', node: null as never }];
    const blank = buildCreateNotificationPayload(effectConfig, { ...screenValues(renderedEffect, {}), ACTION: 'CREATE', QMART: 'R1', QMTXT: 'Pump test' }) as Record<string, any>;
    expect(blank.EFFECT).toBe('');
    const typed = buildCreateNotificationPayload(effectConfig, { ...screenValues(renderedEffect, { EFFECT: '3' }), ACTION: 'CREATE', QMART: 'R1', QMTXT: 'Pump test' }) as Record<string, any>;
    expect(typed.EFFECT).toBe('3');
    expect(typed.QMART).toBe('R1');
    expect(Object.keys(typed)).toEqual([...Object.keys(effectTemplate), 'ZUSER_ID']);
  });
});
