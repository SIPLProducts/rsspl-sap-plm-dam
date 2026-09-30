import { describe, expect, it } from 'vitest';
import {
  buildCreateFunctionalLocationPayload,
  getCreateFunctionalLocationBusinessResult,
} from '@/lib/sapFunctionalLocationCreate';

describe('Functional Location creation', () => {
  it('preserves configured fields and overlays matching screen values only', () => {
    const payload = buildCreateFunctionalLocationPayload({
      bodyRootKey: '',
      bodyTemplate: JSON.stringify({ ACTION: 'CREATE', TPLNR: '1131-15', BUKRS: '3116', FUTURE_SAP_FIELD: 'keep-me' }),
    }, { tplnr: '1131-16', bukrs: '4000', NOT_CONFIGURED: 'do-not-send' });

    expect(payload).toEqual({ ACTION: 'CREATE', TPLNR: '1131-16', BUKRS: '4000', FUTURE_SAP_FIELD: 'keep-me' });
  });

  it('preserves a configured root object and its key casing', () => {
    const payload = buildCreateFunctionalLocationPayload({
      bodyRootKey: 'CREATE',
      bodyTemplate: JSON.stringify({ CREATE: { Action: 'CREATE', TPLNR: '' } }),
    }, { TPLNR: '1131-15' });

    expect(payload).toEqual({ CREATE: { Action: 'CREATE', TPLNR: '1131-15' } });
  });

  it('accepts the latest SUCCE and 200 response and returns its message', () => {
    const result = getCreateFunctionalLocationBusinessResult(JSON.stringify([{
      MSGTXT: 'Functional Location 1131-15 created successfully using Structure Indicator RSPL',
      NUMBER: '200', STATUS: 'SUCCE',
    }]));

    expect(result.failed).toBe(false);
    expect(result.message).toContain('1131-15 created successfully');
  });

  it('prioritizes an SAP failure row over a success row', () => {
    const result = getCreateFunctionalLocationBusinessResult([
      { MSGTXT: 'Created successfully', NUMBER: '200', STATUS: 'SUCCE' },
      { MSGTXT: 'Validation failed', NUMBER: '400', STATUS: 'FALSE' },
    ]);

    expect(result.failed).toBe(true);
    expect(result.message).toBe('Validation failed');
  });
});