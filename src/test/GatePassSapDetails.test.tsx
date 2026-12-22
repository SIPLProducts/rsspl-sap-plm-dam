import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { parseGatePassReply, buildGatePassBody } from '@/lib/sapGatePass';
import { gatePassHistory, parseGatePassList } from '@/lib/sapGatePassList';
import { normalizeRgpRecord, buildRgpChangePayload } from '@/lib/sapRgpChange';
import { formatSapDocumentDate } from '@/lib/gatePassSapDetails';
import GatePassPrint from '@/components/gatepass/GatePassPrint';
import { SapDocumentPeople } from '@/components/shared/SapDocumentPeople';

const header = {
  rlNo: '1000000030', gpNo: '4000000008', gpType: 'RGP', gpStatus: 'REJECTED', gpLevel: 3,
  passDate: '2026-12-15', reqName: '2000', preparedBy: 'Engineer/Officer', reqDate: '2026-12-15',
  hodName: '2001', hodUser: '2001', hodDate: '2026-12-15', hodRemarks: 'Reviewed',
  gpLevel1Name: 'Store Incharge', gpLevel1Date: '2026-12-15', gpLevel2Name: 'Plant SCM Head', gpLevel2Date: '2026-12-16',
  gpLevel3Name: 'Plant Head', gpLevel3Date: '2026-12-18', returnDate: '2026-12-17',
};
const snake = (h: Record<string, unknown>) => Object.fromEntries(Object.entries(h).map(([k, v]) => [k.replace(/([A-Z])/g, '_$1').toUpperCase(), v]));
const parse = (h: Record<string, unknown>, approvals: unknown[] = []) => {
  const result = parseGatePassReply({ success: true, header: h, items: [], approvals }, 'RGP');
  if (!result.ok) throw new Error(result.message);
  return result;
};
afterEach(cleanup);
describe('response-only SAP document details', () => {
  for (const kind of ['RGP', 'NRGP'] as const) {
    for (const alias of ['camelCase', 'underscore']) {
      it(`${kind} parses ${alias} requester, HOD and stage metadata`, () => {
        const raw = { ...header, gpType: kind };
        const result = parseGatePassReply({ success: true, header: alias === 'camelCase' ? raw : snake(raw), approvals: [] }, kind);
        expect(result.ok).toBe(true);
        if (!result.ok) throw new Error(result.message);
        expect(result.header).toMatchObject({ ...raw, gpLevel: '3' });
        expect(gatePassHistory(result)['plant-head']).toEqual({ decision: 'rejected', name: 'Plant Head', date: '2026-12-18' });
        expect(normalizeRgpRecord(alias === 'camelCase' ? raw : snake(raw))).toMatchObject({ reqName: '2000', preparedBy: 'Engineer/Officer', hodUser: '2001', gpLevel3Date: '2026-12-18' });
      });
    }
    it(`${kind} print displays returned details and omits NRGP return date`, () => {
      const result = parseGatePassReply({ success: true, header: { ...header, gpType: kind }, approvals: [] }, kind);
      if (!result.ok) throw new Error(result.message);
      const form = { gpNo: header.gpNo, rlNo: header.rlNo, plant: '', plantName: '', date: header.passDate, department: '', order: '', po: '', address: '', vehicle: '', purpose: '', returnDate: header.returnDate, preparedBy: header.preparedBy };
      const { container } = render(<GatePassPrint kind={kind} form={form} rows={[]} history={gatePassHistory(result)} details={result.header} />);
      expect(container.textContent).toContain('Prepared By: Engineer/Officer');
      expect(container.textContent).toContain('Requester Name: 2000');
      expect(container.textContent).toContain('HOD Name: 2001');
      expect(container.textContent).toContain('HOD Remarks: Reviewed');
      expect(container.textContent).toContain('18-12-2026');
      expect(container.textContent).not.toContain('undefined');
      expect(container.textContent?.includes('EXPECTED DATE OF RETURN')).toBe(kind === 'RGP');
    });
  }
  it('uses only available header values with empty approvals', () => {
    const h = gatePassHistory(parse({ gpType: 'RGP', gpStatus: 'PENDING', gpLevel: 1, gpLevel2Date: '20261216' }));
    expect(h['store-incharge']).toEqual({ decision: 'pending', name: '', date: '' });
    expect(h['plant-scm-head']).toEqual({ decision: 'pending', name: '', date: '2026-12-16' });
    expect(h['plant-head']).toEqual({ decision: 'pending', name: '', date: '' });
  });
  it('preserves explicit approval metadata and status before header fallback', () => {
    const h = gatePassHistory(parse(header, [{ REL_LEVEL: 3, APPROVER_NAME: 'Actual approver', REL_DATE: '20261219', STATUS: 'REVOKED' }]));
    expect(h['plant-head']).toEqual({ decision: 'pending', name: 'Actual approver', date: '2026-12-19' });
  });
  it('retains names and dates from list approval arrays and nested objects', () => {
    for (const approvals of [[{ relLevel: 1, approverName: 'List approver', relDate: '20261220' }], { storeIncharge: { name: 'List approver', date: '20261220' } }]) {
      const [record] = parseGatePassList([{ ...header, approvals }], 'RGP');
      expect(gatePassHistory(record)['store-incharge']).toMatchObject({ name: 'List approver', date: '2026-12-20' });
    }
  });
  it('supports underscore list records while retaining exact type isolation', () => {
    const records = parseGatePassList([snake(header), snake({ ...header, gpType: 'NRGP' })], 'RGP');
    expect(records).toHaveLength(1);
    expect(gatePassHistory(records[0])['plant-head']).toMatchObject({ name: 'Plant Head', date: '2026-12-18' });
  });
  it.each([['2026-12-18', '18-12-2026'], ['20261218', '18-12-2026'], ['', ''], ['0000-00-00', ''], ['00000000', ''], ['2026-02-30', '']])('formats %s without generating a date', (input, output) => {
    expect(formatSapDocumentDate(input)).toBe(output);
  });
  it('does not create missing stage names or dates in RL output', () => {
    const { container } = render(<SapDocumentPeople details={normalizeRgpRecord({ RL_NO: '1' })} showStages />);
    expect(container.textContent).not.toContain('Store Incharge');
    expect(container.textContent).not.toMatch(/\d{2}-\d{2}-\d{4}/);
  });
  it('keeps returned metadata out of existing SAP write payloads', () => {
    expect(buildGatePassBody('APPROVE_GP', '2004', header.gpNo)).toEqual({ ACTION: 'APPROVE_GP', GP_NO: header.gpNo, USERID: '2004' });
    const payload = buildRgpChangePayload({ bodyTemplate: '' }, normalizeRgpRecord(header), { order: '', po: '', purpose: '', address: '', vehicle: '', returnDate: '', remarks: '' }, []);
    expect(payload).not.toHaveProperty('preparedBy');
    expect(payload).not.toHaveProperty('gpLevel3Date');
    expect(payload).not.toHaveProperty('HOD_DATE');
  });
});