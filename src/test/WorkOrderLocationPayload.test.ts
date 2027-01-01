import { describe, expect, it } from 'vitest';
import { buildCreateWorkOrderPayload } from '@/lib/sapWorkOrderCreate';
import { buildChangeWorkOrderPayload, verifyChangeWorkOrderApplied } from '@/lib/sapWorkOrderChange';
import { applyWorkOrderLocation } from '@/lib/workOrderLocationPayload';

const location = { ABCINDIC: 'A', SORTFIELD: '000SORT' };
const legacy = { number: '', text: '', untouched: 'KEEP' };
const itemized = { AUFNR: '', KTEXT: '', untouched: 'KEEP', OPERATIONS: [], COMPONENTS: [] };
const shapes = [
  { name: 'row', template: legacy, root: '', header: (p: any) => p },
  { name: 'array', template: [legacy], root: '', header: (p: any) => p[0] },
  { name: 'rooted array', template: { CHANGE: [legacy] }, root: 'CHANGE', header: (p: any) => p.CHANGE[0] },
  { name: 'itemized', template: itemized, root: '', header: (p: any) => p },
];

describe('Existing OpAct Increment request mapping', () => {
  it.each(['0010', '0030', ''])('preserves the exact mapped increment string %s', value => {
    expect(buildCreateWorkOrderPayload({ bodyTemplate: '{"OP_INCR":""}' }, { ConfiguredPayload: { OP_INCR: value } })).toMatchObject({ OP_INCR: value });
    for (const shape of shapes) {
      const template = JSON.parse(JSON.stringify(shape.template));
      shape.header(template).OP_INCR = '';
      const result = buildChangeWorkOrderPayload({ bodyTemplate: JSON.stringify(template), bodyRootKey: shape.root }, { ConfiguredPayload: { OP_INCR: value }, Edits: { header: { OP_INCR: value } } });
      expect(shape.header(result).OP_INCR).toBe(value);
    }
  });
  it('does not add an increment write key to unmapped payloads', () => {
    expect(buildCreateWorkOrderPayload({ bodyTemplate: '{}' }, { ConfiguredPayload: {} })).not.toHaveProperty('OP_INCR');
    for (const shape of shapes) expect(shape.header(buildChangeWorkOrderPayload({ bodyTemplate: JSON.stringify(shape.template), bodyRootKey: shape.root }, {}))).not.toHaveProperty('OP_INCR');
  });
});

describe('Authorized Work Order Location payload values', () => {
  it.each(shapes)('verifies ABCINDIC priority in $name readback without changing writes', shape => {
    const config = { bodyTemplate: JSON.stringify(shape.template), bodyRootKey: shape.root };
    const edits = { header: { ABCKZ: 'A' } };
    const payload = buildChangeWorkOrderPayload(config, { Edits: edits, Location: location });
    expect(verifyChangeWorkOrderApplied(edits, payload, { ABCINDIC: 'A', ABCIND: 'B' }).applied).toBe(true);
    expect(verifyChangeWorkOrderApplied(edits, payload, { abcindic: 'A' }).applied).toBe(true);
    expect(verifyChangeWorkOrderApplied(edits, payload, { ABCINDIC: 'B', ABCIND: 'A' }).mismatched).toContain('ABCINDIC');
    expect(verifyChangeWorkOrderApplied(edits, payload, { ABCINDIC: '', ABCIND: 'A' }).applied).toBe(false);
  });
  it.each(['1', '2', '3', 'A', 'B', 'C', ''])('sends the exact selected ABC Indicator code %s in Create and every Change shape', code => {
    const selected = { ...location, ABCINDIC: code };
    expect(buildCreateWorkOrderPayload({ bodyTemplate: '{}' }, { Location: selected })).toMatchObject(selected);
    for (const shape of shapes) {
      const payload = buildChangeWorkOrderPayload({ bodyTemplate: JSON.stringify(shape.template), bodyRootKey: shape.root }, { Location: selected });
      expect(shape.header(payload)).toMatchObject(selected);
    }
  });
  it.each(['', 'CREATE'])('adds only two Location keys to the existing Create header root %s', root => {
    const header = { AUART: 'ZM01', KTEXT: 'Order', untouched: 'KEEP', OPERATIONS: [], COMPONENTS: [] };
    const config = { bodyTemplate: JSON.stringify(root ? { [root]: header } : header), bodyRootKey: root };
    const before: any = buildCreateWorkOrderPayload(config, {});
    const after: any = buildCreateWorkOrderPayload(config, { Location: location });
    const base = root ? before[root] : before;
    const actual = root ? after[root] : after;
    expect(actual).toEqual({ ...base, ...location });
  });
  it('Create explicit blanks override stale template values', () => {
    const actual = buildCreateWorkOrderPayload({ bodyTemplate: JSON.stringify({ ...location, ABCINDIC: 'STALE', SORTFIELD: 'STALE' }) }, { Location: { ABCINDIC: '', SORTFIELD: '' } });
    expect(actual).toMatchObject({ ABCINDIC: '', SORTFIELD: '' });
  });
  for (const shape of shapes) {
    const config = { bodyTemplate: JSON.stringify(shape.template), bodyRootKey: shape.root };
    it(`adds current Location values without changing other ${shape.name} payload fields`, () => {
      const before = shape.header(buildChangeWorkOrderPayload(config, { OrderNumber: '42', Description: 'Current' }));
      const after = shape.header(buildChangeWorkOrderPayload(config, { OrderNumber: '42', Description: 'Current', Location: location }));
      expect(after).toEqual({ ...before, ...location });
    });
    it(`preserves untouched live values and explicit clears in ${shape.name}`, () => {
      const live = { ABCIND: 'B', SORTFIELD: '000LIVE' };
      const actual = shape.header(buildChangeWorkOrderPayload(config, { SapResponse: live }));
      expect(actual).toMatchObject({ ABCINDIC: 'B', SORTFIELD: '000LIVE' });
      const cleared = shape.header(buildChangeWorkOrderPayload(config, { SapResponse: live, Edits: { header: { ABCKZ: '', EQFNR: '' } } }));
      expect(cleared).toMatchObject({ ABCINDIC: '', SORTFIELD: '' });
    });
    it(`checks touched Location values against fetch aliases in ${shape.name}`, () => {
      const edits = { header: { ABCKZ: 'A', EQFNR: '000SORT' } };
      const payload = buildChangeWorkOrderPayload(config, { Location: location, Edits: edits });
      expect(verifyChangeWorkOrderApplied(edits, payload, { ABCIND: 'A', SORTFIELD: '000SORT' })).toEqual({ applied: true, mismatched: [] });
      expect(verifyChangeWorkOrderApplied(edits, payload, { ABCIND: 'B', SORTFIELD: 'OLD' })).toEqual({ applied: false, mismatched: ['ABCINDIC', 'SORTFIELD'] });
    });
  }
  it('keeps existing write key casing and ignores unrelated drafts', () => {
    const target = { abcindic: 'OLD', sortfield: 'OLD', OTHER: 'KEEP' };
    applyWorkOrderLocation(target, undefined, { ABCKZ: 'C', EQFNR: '', OTHER: 'CHANGE' });
    expect(target).toEqual({ abcindic: 'C', sortfield: '', OTHER: 'KEEP' });
  });
});