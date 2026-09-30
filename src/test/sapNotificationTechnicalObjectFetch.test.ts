import { describe, expect, it } from 'vitest';
import { buildNotificationTechnicalObjectFetchPayload, findNotificationTechnicalObjectFetchConfig, normalizeNotificationTechnicalObjectResponse } from '@/lib/sapNotificationTechnicalObjectFetch';
import type { SapApiConfig } from '@/lib/sapConfig';

describe('Notification technical object FETCH', () => {
  it('overlays lookup values case-insensitively and preserves configured fields', () => {
    const payload = buildNotificationTechnicalObjectFetchPayload({
      bodyRootKey: '', bodyTemplate: JSON.stringify({ action: 'CREATE', fetch_type: '', equnr: '', tplnr: '', SAP_ONLY: 'keep' }),
    }, { EQUNR: ' 100000004 ', TPLNR: ' 1100-RDFPIT ' });
    expect(payload).toEqual({ action: 'FETCH', fetch_type: 'TECHNICAL_OBJECT', equnr: '100000004', tplnr: '1100-RDFPIT', SAP_ONLY: 'keep' });
  });

  it('supports a Functional Location lookup with blank Equipment', () => {
    const payload = buildNotificationTechnicalObjectFetchPayload({
      bodyRootKey: '', bodyTemplate: JSON.stringify({ ACTION: '', FETCH_TYPE: '', EQUNR: 'old', TPLNR: '', SAP_ONLY: 'keep' }),
    }, { EQUNR: '', TPLNR: ' 1100-RDFPIT ' });
    expect(payload).toEqual({ ACTION: 'FETCH', FETCH_TYPE: 'TECHNICAL_OBJECT', EQUNR: '', TPLNR: '1100-RDFPIT', SAP_ONLY: 'keep' });
  });

  it('selects separate configured APIs for Equipment and Functional Location lookups', () => {
    const config = (name: string): SapApiConfig => ({ name, method: 'POST', status: 'Active' } as SapApiConfig);
    const configs = [config('Create Notification'), config('Equipment Fetch in Notification'), config('Functional Fetch in Notification')];
    expect(findNotificationTechnicalObjectFetchConfig('equipment', configs)?.name).toBe('Equipment Fetch in Notification');
    expect(findNotificationTechnicalObjectFetchConfig('functionalLocation', configs)?.name).toBe('Functional Fetch in Notification');
  });

  it('normalizes wrapped response values and trims SAP padding', () => {
    const result = normalizeNotificationTechnicalObjectResponse(JSON.stringify({ data: {
      STATUS: 'TRUE', MESSAGE: 'Technical object data fetched successfully.', TPLNR: '1100-RDFPIT',
      EQUNR: '100000004         ', IWERK: '3750', SWERK: '3750', INGRP: '', GEWRK: '',
    } }));
    expect(result.values).toMatchObject({ TPLNR: '1100-RDFPIT', EQUNR: '100000004', IWERK: '3750', SWERK: '3750', INGRP: '', GEWRK: '' });
    expect(result.message).toBe('Technical object data fetched successfully.');
  });

  it('normalizes the Functional Location SAP response', () => {
    const result = normalizeNotificationTechnicalObjectResponse({
      STATUS: 'TRUE', MESSAGE: 'Technical object data fetched successfully.', TPLNR: '1100-RDFPIT',
      TPLNR_DESCRIPTION: 'Test1', EQUNR: '', EQUNR_DESCRIPTION: '', IWERK: '3750', SWERK: '3750', INGRP: '', GEWRK: '',
    });
    expect(result.values).toEqual({
      TPLNR: '1100-RDFPIT', TPLNR_DESCRIPTION: 'Test1', EQUNR: '', EQUNR_DESCRIPTION: '',
      IWERK: '3750', SWERK: '3750', INGRP: '', GEWRK: '',
    });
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