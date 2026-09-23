import { describe, expect, it } from 'vitest';
import {
  buildCreateClassMasterPayload,
  getCreateClassMasterBusinessResult,
  getCreateClassMasterResponseColumns,
  getCreateClassMasterResponseLabels,
  normalizeCreateClassMasterResponse,
} from '@/lib/sapClassMasterCreate';

describe('Create Class Master SAP contract', () => {
  it('builds the exact payload with supplied casing and preserves empty values', () => {
    expect(buildCreateClassMasterPayload({
      KLASSE_D: ' zup5 ', KLASSENART: '002', KLSTATUS: '1', KLASSENGR: 'PM',
      VALID_FROM: '', VALID_TO: '', DESC: 'testing',
      char: [{ NAME_CHAR: 'PRESSURE' }, { NAME_CHAR: ' TEMPERATURE ' }],
    })).toEqual({
      KLASSE_D: 'zup5', KLASSENART: '002', KLSTATUS: '1', KLASSENGR: 'PM',
      VALID_FROM: '', VALID_TO: '', DESC: 'testing',
      char: [{ NAME_CHAR: 'PRESSURE' }, { NAME_CHAR: 'TEMPERATURE' }],
    });
  });

  it('preserves every response row and discovers columns in response order', () => {
    const rows = normalizeCreateClassMasterResponse(JSON.stringify([
      { MSGTXT: 'Start', NUMBER: '001', STATUS: '' },
      { MSGTXT: 'Done', NUMBER: '200', STATUS: 'SUCCESS', EXTRA: 0 },
    ]));
    expect(rows).toHaveLength(2);
    expect(getCreateClassMasterResponseColumns(rows)).toEqual(['MSGTXT', 'NUMBER', 'STATUS', 'EXTRA']);
    expect(rows[1].EXTRA).toBe(0);
  });

  it('accepts wrapped response rows and creates readable labels', () => {
    const rows = normalizeCreateClassMasterResponse('{"d":{"results":[{"MSGTXT":"Done","NUMBER":"200"}]}}');
    expect(rows).toHaveLength(1);
    expect(getCreateClassMasterResponseLabels(['MSGTXT', 'NUMBER', 'STATUS', 'NEW_FIELD']))
      .toEqual({ MSGTXT: 'Message Text', NUMBER: 'Message Number', STATUS: 'Status', NEW_FIELD: 'New Field' });
  });

  it('treats the supplied already-created response as a business failure', () => {
    const rows = normalizeCreateClassMasterResponse(JSON.stringify([
      { MSGTXT: 'Start of class processing: 002 ZUP5', NUMBER: '001', STATUS: '' },
      { MSGTXT: 'Class type 002: Class ZUP5 already created', NUMBER: '001', STATUS: '' },
    ]));
    expect(getCreateClassMasterBusinessResult(rows)).toMatchObject({ failed: true, success: false });
  });

  it('recognizes a successful response', () => {
    expect(getCreateClassMasterBusinessResult([
      { MSGTXT: 'Class ZUP5 created successfully', NUMBER: '200', STATUS: 'SUCCESS' },
    ])).toMatchObject({ failed: false, success: true });
  });

  it('rejects malformed JSON', () => {
    expect(() => normalizeCreateClassMasterResponse('{bad')).toThrow('SAP returned an invalid JSON response');
  });
});