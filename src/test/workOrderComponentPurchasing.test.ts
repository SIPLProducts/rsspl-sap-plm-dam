import { describe, expect, it } from 'vitest';
import { componentPurchasingFields, componentPurchasingValue } from '@/components/work-orders/WorkOrderComponentPurchasing';

describe('Component Purchasing response values', () => {
  it('reads all nine supplied API keys without altering the response', () => {
    const row = { PRICE: 74, CURRENCY: 'INR', PRICE_UNIT: 1, MATL_GROUP: 'ELEC_FABR', EKGRP: '362', PURCH_ORG: '3000', GL_ACCOUNT: '0400003195', PREQ_NAME: 'Buyer', TRACKINGNO: 'REF1' };
    const original = { ...row };
    const fields = componentPurchasingFields.filter(field => !field.label.includes('Description'));
    expect(fields.map(field => componentPurchasingValue(row, field.aliases))).toEqual(['74', 'INR', '1', 'ELEC_FABR', '362', '3000', '0400003195', 'Buyer', 'REF1']);
    expect(row).toEqual(original);
  });
  it('reads returned descriptions and does not invent absent descriptions', () => {
    const fields = componentPurchasingFields.filter(field => field.label.includes('Description'));
    const row = { matkl_desc: 'Material text', eknam: 'Buyer text', ekotx: 'Organization text', txt50: 'Account text' };
    expect(fields.map(field => componentPurchasingValue(row, field.aliases))).toEqual(['Material text', 'Buyer text', 'Organization text', 'Account text']);
    expect(fields.map(field => componentPurchasingValue({}, field.aliases))).toEqual(['', '', '', '']);
  });
  it('retains numeric zero and skips blank primary aliases', () => {
    expect(componentPurchasingValue({ PRICE: ' ', PREIS: 0 }, ['PRICE', 'PREIS'])).toBe('0');
    expect(componentPurchasingValue({ PRICE_UNIT: '', PEINH: 1 }, ['PRICE_UNIT', 'PEINH'])).toBe('1');
  });
});