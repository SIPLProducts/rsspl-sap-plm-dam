import { describe, expect, it } from 'vitest';
import { buildNotificationTechnicalObjectFetchPayload, normalizeNotificationTechnicalObjectResponse } from '@/lib/sapNotificationTechnicalObjectFetch';

describe('Notification technical object FETCH', () => {
  it('overlays lookup values case-insensitively and preserves configured fields', () => {
    const payload = buildNotificationTechnicalObjectFetchPayload({
      bodyRootKey: '', bodyTemplate: JSON.stringify({ action: 'CREATE', fetch_type: '', equnr: '', tplnr: '', SAP_ONLY: 'keep' }),
    }, { EQUNR: ' 100000004 ', TPLNR: ' 1100-RDFPIT ' });
    expect(payload).toEqual({ action: 'FETCH', fetch_type: 'TECHNICAL_OBJECT', equnr: '100000004', tplnr: '1100-RDFPIT', SAP_ONLY: 'keep' });
  });

  it('normalizes wrapped response values and trims SAP padding', () => {
    const result = normalizeNotificationTechnicalObjectResponse(JSON.stringify({ data: {
      STATUS: 'TRUE', MESSAGE: 'Technical object data fetched successfully.', TPLNR: '1100-RDFPIT',
      EQUNR: '100000004         ', IWERK: '3750', SWERK: '3750', INGRP: '', GEWRK: '',
    } }));
    expect(result.values).toMatchObject({ TPLNR: '1100-RDFPIT', EQUNR: '100000004', IWERK: '3750', SWERK: '3750', INGRP: '', GEWRK: '' });
    expect(result.message).toBe('Technical object data fetched successfully.');
  });

  it('keeps absent fields absent while retaining explicit blanks', () => {
    const result = normalizeNotificationTechnicalObjectResponse({ STATUS: 'TRUE', EQUNR: '100000004', GEWRK: '' });
    expect(result.values).toEqual({ EQUNR: '100000004', GEWRK: '' });
    expect(result.values).not.toHaveProperty('TPLNR');
  });

  it('surfaces SAP failure messages', () => {
    expect(() => normalizeNotificationTechnicalObjectResponse({ STATUS: 'FALSE', MESSAGE: 'Technical object not found.' })).toThrow('Technical object not found.');
  });
});