import { describe, expect, it } from 'vitest';
import { buildCreateWorkOrderPayload } from '@/lib/sapWorkOrderCreate';
import { buildChangeWorkOrderPayload } from '@/lib/sapWorkOrderChange';
import { componentPurchasingDrafts, componentPurchasingValues } from '@/lib/workOrderComponentPurchasing';
import { parseComponentFetchResponse } from '@/lib/sapWorkOrderComponentFetch';

const fields = [
  ['EKGRP', 'EKGRP', '362'], ['SAKTO', 'GL_ACCOUNT', '0400003195'],
  ['PREIS', 'PRICE', 74], ['WAERS', 'CURRENCY', 'INR'], ['PEINH', 'PRICE_UNIT', 1],
  ['MATKL', 'MATL_GROUP', 'ELEC_FABR'], ['EKORG', 'PURCH_ORG', '3000'],
  ['AFNAM', 'PREQ_NAME', 'Buyer'], ['BEDNR', 'TRACKINGNO', 'REF1'],
] as const;
const drafts = Object.fromEntries(fields.map(([popup, , value]) => [popup, String(value)]));
const values = Object.fromEntries(fields.map(([, key, value]) => [key, value]));
const component = (id: string) => ({ ItemNumber: id, ComponentNumber: `M${id}`, Description: 'Part', Quantity: 1, Unit: 'NOS', ProductType: '', StorageLocation: '' });
const live = (id: string) => ({ COM_ACT: '', ITEMNO: id, MATNR: `M${id}`, MATXT: 'Part', MENGE: 1, EINHEIT: 'NOS', PRODUCTTYPE: '', LGORT: '', ACTIVITY: '0010', ...values });
const template = { AUFNR: '', OPERATIONS: [], COMPONENTS: [{ COM_ACT: '', ITEMNO: '', MATNR: '', MATXT: '', MENGE: 0, EINHEIT: '', PRODUCTTYPE: '', LGORT: '', ACTIVITY: '' }, { COM_ACT: '', ITEMNO: '', PRICE: 999 }], SERVICES: [] };
const config = { bodyTemplate: JSON.stringify(template), bodyRootKey: '' };
const create = (external = drafts) => buildCreateWorkOrderPayload(config, { Components: [component('0010'), component('0020')], ComponentExternals: [{}, external] }) as typeof template;
const change = (external: Record<string, string> = drafts) => buildChangeWorkOrderPayload(config, { OrderNumber: '210000000346', SapResponse: { COMPONENTS: [live('0010'), live('0020')] }, Components: [component('0010'), component('0020')], ComponentExternals: [{}, external], ComponentOperationNumbers: ['0010', '0010'] }) as typeof template;

describe('nine component purchasing write mappings', () => {
  it.each(fields)('Create maps %s to %s on the second component', (popup, key, expected) => {
    expect(create().COMPONENTS[1]).toHaveProperty(key, expected);
    expect(create().COMPONENTS[0]).toHaveProperty(key, '');
  });
  it.each(fields)('Change maps %s to %s on the second component', (popup, key, expected) => {
    expect(change().COMPONENTS[1]).toHaveProperty(key, expected);
  });
  it('keeps unchanged live rows unflagged despite missing template fields', () => {
    expect(change().COMPONENTS.map(row => row.COM_ACT)).toEqual(['', '']);
  });
  it.each(fields)('Change submits an explicit clear of %s and flags only that component', (popup, key) => {
    const rows = change({ ...drafts, [popup]: '' }).COMPONENTS;
    expect(rows[1]).toHaveProperty(key, '');
    expect(rows.map(row => row.COM_ACT)).toEqual(['', 'CHANGE']);
  });
  it('retains zero price, zero price unit, and a leading-zero account', () => {
    expect(create({ ...drafts, PREIS: '0', PEINH: '0' }).COMPONENTS[1]).toMatchObject({ PRICE: 0, PRICE_UNIT: 0, GL_ACCOUNT: '0400003195' });
  });
  it('never sends sample purchasing values for unfilled Create boxes', () => {
    expect(create({}).COMPONENTS[1]).toMatchObject({ PRICE: '', PRICE_UNIT: '', CURRENCY: '', GL_ACCOUNT: '' });
  });
  it('preserves live response aliases without inventing Change actions', () => {
    const aliasLive = { ...live('0010'), GL_ACCOUNT: '', SAKTO: '0400003195', PRICE: '', PREIS: 74 };
    const result = buildChangeWorkOrderPayload(config, { SapResponse: { COMPONENTS: [aliasLive] }, Components: [component('0010')], ComponentOperationNumbers: ['0010'] }) as typeof template;
    expect(result.COMPONENTS[0]).toMatchObject({ GL_ACCOUNT: '0400003195', PRICE: 74, COM_ACT: '' });
  });
  it('assigns a change flag after a second-component operation-only edit', () => {
    const result = buildChangeWorkOrderPayload(config, { SapResponse: { COMPONENTS: [live('0010'), live('0020')] }, Components: [component('0010'), component('0020')], ComponentOperationNumbers: ['0010', '20'] }) as typeof template;
    expect(result.COMPONENTS[1]).toMatchObject({ ACTIVITY: '0020', COM_ACT: 'CHANGE' });
    expect(result.COMPONENTS[0].COM_ACT).toBe('');
  });
  it.each(['PREIS', 'PEINH'])('flags zero-to-blank and blank-to-zero edits for %s', popup => {
    const key = popup === 'PREIS' ? 'PRICE' : 'PRICE_UNIT';
    for (const [before, after] of [[0, ''], ['', '0']] as const) {
      const result = buildChangeWorkOrderPayload(config, { SapResponse: { COMPONENTS: [{ ...live('0010'), [key]: before }] }, Components: [component('0010')], ComponentExternals: [{ [popup]: after }] }) as typeof template;
      expect(result.COMPONENTS[0]).toMatchObject({ COM_ACT: 'CHANGE', [key]: after === '' ? '' : 0 });
    }
  });
  it('does not reuse old-material purchasing fields after a partial replacement fetch', () => {
    const result = buildChangeWorkOrderPayload(config, { SapResponse: { COMPONENTS: [live('0010')] }, Components: [{ ...component('0010'), ComponentNumber: 'NEW' }], ComponentExternals: [{ PREIS: '12' }] }) as typeof template;
    expect(result.COMPONENTS[0]).toMatchObject({ MATNR: 'NEW', PRICE: 12, GL_ACCOUNT: '', CURRENCY: '', PREQ_NAME: '', COM_ACT: 'CHANGE' });
  });
  it('sends purchasing data on new rows and preserves it on removed rows', () => {
    const result = buildChangeWorkOrderPayload(config, { SapResponse: { COMPONENTS: [live('0010')] }, Components: [component('0020')], ComponentExternals: [drafts] }) as typeof template;
    expect(result.COMPONENTS[0]).toMatchObject({ ITEMNO: '0020', COM_ACT: 'CREATE', ...values });
    expect(result.COMPONENTS[1]).toMatchObject({ ITEMNO: '0010', COM_ACT: 'DELETE', ...values });
  });
  it('keeps Operations and Services separate from component values', () => {
    const result = buildCreateWorkOrderPayload(config, { Components: [component('0010')], ComponentExternals: [drafts], Operations: [{ OperationNumber: '0010' }], OperationExternals: [{ PREIS: '25', WAERS: 'USD', SERVICES: JSON.stringify([{ SRVPOS: 'S1', BRTWR: '12', SAKTO: '500' }]) }] }) as Record<string, Record<string, unknown>[]>;
    expect(result.OPERATIONS[0]).toMatchObject({ PREIS: '25', WAERS: 'USD' });
    expect(result.SERVICES[0]).toMatchObject({ GROSS_PRICE: '12', GL_ACCOUNT: '500' });
    expect(result.COMPONENTS[0]).toMatchObject(values);
  });
});

describe('matching-material component sources', () => {
  it('lets confirmed edits and clears override the current material fetch', () => {
    expect(componentPurchasingDrafts('M2', { material: 'M2', values: drafts }, { _MATERIAL: 'M2', PREIS: '80', AFNAM: '' })).toMatchObject({ PREIS: '80', AFNAM: '', SAKTO: '0400003195' });
  });
  it('does not submit values from the previous material', () => {
    const result = componentPurchasingDrafts('M2', { material: 'M1', values: drafts }, { ...drafts, _MATERIAL: 'M1' });
    expect(componentPurchasingValues({}, result)).toEqual(Object.fromEntries(fields.map(([, key]) => [key, ''])));
  });
  it('uses the new material fetch rather than old confirmed edits', () => {
    expect(componentPurchasingDrafts('M2', { material: 'M2', values: { PREIS: '30', SAKTO: '0500' } }, { ...drafts, _MATERIAL: 'M1' })).toMatchObject({ PREIS: '30', SAKTO: '0500', AFNAM: '' });
  });
  it('loads all nine keys from Component Fetch, including Requisitioner and Tracking Number', () => {
    expect(parseComponentFetchResponse({ STATUS: 'TRUE', ...values }).popupValues).toEqual(drafts);
  });
  it('retains configured legacy row shape and maps only its supported fields', () => {
    const legacy = { bodyTemplate: JSON.stringify([{ number: '', gl_account: '', price: 0, currency: '' }]), bodyRootKey: '' };
    const result = buildChangeWorkOrderPayload(legacy, { OrderNumber: '210000000346', ComponentExternals: [drafts] });
    expect(result).toEqual([{ number: '210000000346', gl_account: '0400003195', price: 74, currency: 'INR' }]);
  });
  it('allows explicitly clearing a numeric price in the legacy shape', () => {
    const legacy = { bodyTemplate: JSON.stringify([{ number: '', price: 0 }]), bodyRootKey: '' };
    expect(buildChangeWorkOrderPayload(legacy, { ComponentExternals: [{ PREIS: '' }] })).toEqual([{ number: '', price: '' }]);
  });
});