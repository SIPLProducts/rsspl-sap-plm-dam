import { it, expect } from 'vitest';
import { normalizeNotificationTechnicalObjectResponse } from '@/lib/sapNotificationTechnicalObjectFetch';
const reply = { STATUS: 'TRUE', MESSAGE: 'ok', TPLNR: '1100-RDFPIT', EQUNR: '100000004', IWERK: '3750', SWERK: '3750', BUKRS: '3116', INGRP: 'OPR', GEWRK: '3750EL' };
it('reads Company Code BUKRS from technical object reply', () => {
  expect(normalizeNotificationTechnicalObjectResponse(JSON.stringify(reply)).values.BUKRS).toBe('3116');
});
it('leaves BUKRS absent when SAP does not return it', () => {
  const { BUKRS, ...rest } = reply; void BUKRS;
  expect('BUKRS' in normalizeNotificationTechnicalObjectResponse(JSON.stringify(rest)).values).toBe(false);
});
