import { describe, expect, it } from 'vitest';
import {
  CHANGE_CLASS_MASTER_SAMPLE_PAYLOAD,
  CHANGE_CLASS_MASTER_SAMPLE_RESPONSE,
  buildChangeClassMasterPayload,
  getChangeClassMasterBusinessResult,
  getChangeClassMasterResponseColumns,
  getChangeClassMasterResponseLabels,
} from '@/lib/sapClassMasterChange';
import { normalizeCreateClassMasterResponse } from '@/lib/sapClassMasterCreate';

describe('Change Class Master SAP contract', () => {
  it('builds the exact lowercase wrapper and uppercase SAP fields', () => {
    expect(buildChangeClassMasterPayload({
      KLASSE_D: ' ZUP3 ', KLASSENART: '002', KLSTATUS: '1', KLASSENGR: '',
      VALID_FROM: '2022-09-22', VALID_TO: '9999-12-31', DESC: 'testing5',
      CHAR: [{ NAME_CHAR: 'MVLMVTW' }],
    })).toEqual(CHANGE_CLASS_MASTER_SAMPLE_PAYLOAD);
  });

  it('preserves blanks and supports multiple characteristics', () => {
    expect(buildChangeClassMasterPayload({ CHAR: [{ NAME_CHAR: 'A' }, { NAME_CHAR: ' B ' }] }).change)
      .toMatchObject({ KLASSENGR: '', VALID_FROM: '', DESC: '', CHAR: [{ NAME_CHAR: 'A' }, { NAME_CHAR: 'B' }] });
  });

  it('parses direct response rows dynamically in encounter order', () => {
    const rows = normalizeCreateClassMasterResponse(JSON.stringify([
      { MSGTXT: 'Started', NUMBER: '001' },
      { NUMBER: '200', EXTRA_FIELD: 'kept' },
    ]));
    expect(getChangeClassMasterResponseColumns(rows)).toEqual(['MSGTXT', 'NUMBER', 'EXTRA_FIELD']);
    expect(getChangeClassMasterResponseLabels(['MSGTXT', 'NUMBER', 'EXTRA_FIELD']))
      .toEqual({ MSGTXT: 'Message Text', NUMBER: 'Message Number', EXTRA_FIELD: 'Extra Field' });
  });

  it('accepts wrapped response rows', () => {
    expect(normalizeCreateClassMasterResponse('{"d":{"results":[{"NUMBER":"200"}]}}')).toEqual([{ NUMBER: '200' }]);
  });

  it('treats the supplied informational and success rows as success', () => {
    expect(getChangeClassMasterBusinessResult(CHANGE_CLASS_MASTER_SAMPLE_RESPONSE)).toMatchObject({ success: true, failed: false });
  });

  it('rejects explicit SAP failures even when another row has 200', () => {
    expect(getChangeClassMasterBusinessResult([
      { MSGTXT: 'Class updated successfully', NUMBER: '200' },
      { MSGTXT: 'Update failed', NUMBER: '001' },
    ])).toMatchObject({ success: false, failed: true });
  });

  it('rejects malformed JSON', () => {
    expect(() => normalizeCreateClassMasterResponse('{bad')).toThrow('SAP returned an invalid JSON response');
  });
});
