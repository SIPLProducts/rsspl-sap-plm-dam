import { describe, expect, it } from 'vitest';
import { workOrderFieldGroup, workOrderGroups } from '@/components/work-orders/workOrderPresentation';

describe('SAP Work Order presentation groups', () => {
  it.each([
    ['BUKRS', 'organization', 'additional'], ['SWERK', 'location', 'location'],
    ['KOSTL', 'account', 'location'], ['WARPL', 'maintenance', 'planning'],
    ['ERNAM', 'control', 'control'], ['INGPR', 'responsibility', 'header'],
    ['GSTRP', 'dates', 'header'], ['TPLNR', 'reference', 'header'],
    ['MSAUS', 'malfunction', 'header'], ['Z_NEW_FIELD', 'other', 'header'],
  ])('places %s without changing its field metadata', (key, group, tab) => {
    const field = { key, path: key, label: key, dataType: 'string', section: 'header' as const, required: false };
    const before = { ...field };
    expect(workOrderFieldGroup(field)).toBe(group);
    expect(workOrderGroups.find(candidate => candidate.key === group)?.tab).toBe(tab);
    expect(field).toEqual(before);
  });
  it('recognizes lower-case Change API fields', () => {
    expect(workOrderFieldGroup({ key: 'text', path: 'text', label: 'Description', dataType: 'string', section: 'header', required: false })).toBe('central');
  });
});
import { workOrderSapSections, workOrderSapTables, pickByAliases } from '@/components/work-orders/workOrderPresentation';
describe('SAP layout catalog', () => {
  it('covers every non-table SAP tab and reads values case-insensitively', () => {
    const tabs = new Set([...workOrderSapSections.map(s => s.tab), ...workOrderSapTables.map(t => t.tab)]);
    ['header', 'costs', 'partner', 'objects', 'additional', 'location', 'planning', 'control'].forEach(tab => expect(tabs.has(tab)).toBe(true));
    expect(pickByAliases({ bukrs: '3116' }, ['BUKRS'])).toBe('3116');
    expect(pickByAliases({}, ['BUKRS'])).toBeUndefined();
  });
});
