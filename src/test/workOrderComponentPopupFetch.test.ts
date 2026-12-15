import { describe, expect, it } from 'vitest';
import { componentPopupDrafts, parseComponentFetchResponse } from '@/lib/sapWorkOrderComponentFetch';

describe('Component Fetch popup metadata', () => {
  it('maps the supplied purchasing and pricing fields separately from table values', () => {
    const result = parseComponentFetchResponse({ status: 'TRUE', pur_group: '', purch_org: '', matl_group: 'ELEC_FABR', price: 74.00, currency: 'INR', price_unit: 1, gl_account: '430000005' });
    expect(result.popupValues).toEqual({ EKGRP: '', EKORG: '', MATKL: 'ELEC_FABR', PREIS: '74', WAERS: 'INR', PEINH: '1', SAKTO: '430000005' });
    expect(result.values).toEqual({});
  });
  it('retains zero, empty fields and case-insensitive response keys', () => {
    expect(parseComponentFetchResponse({ STATUS: 'TRUE', PRICE: 0, PRICE_UNIT: 0, CURRENCY: '', PUR_GROUP: '362', PURCH_ORG: '3000' }).popupValues)
      .toEqual({ PREIS: '0', PEINH: '0', WAERS: '', EKGRP: '362', EKORG: '3000' });
  });
  it('does not populate metadata from a failed response', () => {
    expect(parseComponentFetchResponse({ status: 'FALSE', price: 74 }).popupValues).toBeUndefined();
  });
  it('preserves explicit edits and clears for the same material', () => {
    expect(componentPopupDrafts('10003356', { material: '10003356', values: { PREIS: '74', MATKL: 'ELEC_FABR' } }, { PREIS: '80', MATKL: '' }))
      .toEqual({ PREIS: '80', MATKL: '' });
  });
  it('hides all nine obsolete purchasing values after material changes, preserving unrelated fields', () => {
    const result = componentPopupDrafts('new', { material: 'old', values: { PREIS: '74' } }, { PREIS: '80', AFNAM: 'Requester', INFNR: 'Info' });
    expect(result.PREIS).toBe('');
    expect(result.MATKL).toBe('');
    expect(result.AFNAM).toBe('');
    expect(result.INFNR).toBe('Info');
  });
  it('leaves existing drafts unchanged without Component Fetch metadata', () => {
    expect(componentPopupDrafts('10003356', undefined, { SAKTO: '4000' })).toEqual({ SAKTO: '4000' });
  });
});