import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { parseGatePassReply, buildGatePassBody } from '@/lib/sapGatePass';
import { gatePassHistory, parseGatePassList } from '@/lib/sapGatePassList';
import { normalizeRgpRecord, buildRgpChangePayload } from '@/lib/sapRgpChange';
import { formatSapDocumentDate } from '@/lib/gatePassSapDetails';
import GatePassPrint from '@/components/gatepass/GatePassPrint';
import GatePassFormView from '@/components/gatepass/GatePassForm';
import { SapDocumentPeople } from '@/components/shared/SapDocumentPeople';
import { emptyHistory } from '@/lib/gatePass';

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
    it(`${kind} print displays returned details and return date`, () => {
      const result = parseGatePassReply({ success: true, header: { ...header, gpType: kind }, approvals: [] }, kind);
      if (!result.ok) throw new Error(result.message);
      const form = { gpNo: header.gpNo, rlNo: header.rlNo, plant: '', plantName: '', date: header.passDate, department: '', order: '', po: '', address: '', vehicle: '', purpose: '', returnDate: header.returnDate, preparedBy: header.preparedBy };
      const { container } = render(<GatePassPrint kind={kind} form={form} rows={[]} history={gatePassHistory(result)} details={result.header} />);
      expect(container.textContent).not.toContain('Prepared By:');
      expect(container.textContent).toContain('Requester Name: Engineer/Officer');
      expect(container.textContent).not.toContain('Requester Name: 2000');
      expect(container.textContent).toContain('HOD Name: 2001');
      expect(container.textContent).not.toContain('HOD Remarks:');
      expect(container.textContent).not.toContain('HOD User:');
      expect(container.textContent).toContain('18-12-2026');
      expect(container.textContent).not.toContain('undefined');
      expect(container).toHaveTextContent('To carry following materials');
      if (kind === 'RGP') expect(container).toHaveTextContent('EXPECTED DATE OF RETURN : 17-12-2026');
      else expect(container).not.toHaveTextContent('EXPECTED DATE OF RETURN');
    });
  }
  for (const kind of ['RGP', 'NRGP'] as const) {
    for (const alias of ['camelCase', 'underscore']) {
      it(`${kind} ${alias} requester uses preparedBy in form and print without replacing SAP reqName`, () => {
        const raw = { ...header, gpType: kind };
        const result = parseGatePassReply({ success: true, header: alias === 'camelCase' ? raw : snake(raw), approvals: [] }, kind);
        if (!result.ok) throw new Error(result.message);
        const before = JSON.stringify(result.header);
        const form = { gpNo: header.gpNo, rlNo: header.rlNo, plant: '', plantName: '', date: header.passDate, department: '', order: '', po: '', address: '', vehicle: '', purpose: '', returnDate: header.returnDate, preparedBy: header.preparedBy };
        const props = { kind, form, rows: [], history: emptyHistory(), details: result.header };
        for (const View of [GatePassFormView, GatePassPrint]) {
          const { container, unmount } = render(<View {...props} />);
          expect(container).toHaveTextContent('Requester Name: Engineer/Officer');
          expect(container).not.toHaveTextContent('Requester Name: 2000');
          expect(container).toHaveTextContent('Requester Date: 15-12-2026');
          expect(container).not.toHaveTextContent('Prepared By:');
          unmount();
        }
        expect(result.header.reqName).toBe('2000');
        expect(JSON.stringify(result.header)).toBe(before);
      });
    }
    it(`${kind} missing preparedBy does not fall back to the requester user ID`, () => {
      const result = parseGatePassReply({ success: true, header: { ...header, gpType: kind, preparedBy: '' }, approvals: [] }, kind);
      if (!result.ok) throw new Error(result.message);
      const { container } = render(<SapDocumentPeople details={result.header} requesterNameSource="preparedBy" />);
      expect(container).toHaveTextContent('Requester Name: —');
      expect(container).not.toHaveTextContent('Requester Name: 2000');
    });
  }
  it('keeps the default Requisition Letter requester mapping unchanged', () => {
    const { container } = render(<SapDocumentPeople details={normalizeRgpRecord(header)} />);
    expect(container).toHaveTextContent('Requester Name: 2000');
    expect(container).not.toHaveTextContent('Requester Name: Engineer/Officer');
  });
  it('uses only available header values with empty approvals', () => {
    const h = gatePassHistory(parse({ gpType: 'RGP', gpStatus: 'PENDING', gpLevel: 1, gpLevel2Date: '20261216' }));
    expect(h['store-incharge']).toEqual({ decision: 'pending', name: '', date: '' });
    expect(h['plant-scm-head']).toEqual({ decision: 'pending', name: '', date: '2026-12-16' });
    expect(h['plant-head']).toEqual({ decision: 'pending', name: '', date: '' });
  });
  for (const kind of ['RGP', 'NRGP'] as const) {
    it(`${kind} maps available alternate keys through list and print without changing the SAP record`, () => {
      const raw = { ...header, gpType: kind, sendAddress: '', SENDING_TO: 'Repair Workshop', returnDate: '0000-00-00', EXPECTED_DATE_OF_RETURN: '20261224', gpLevel2Date: '', GP_LEVEL2_APPROVAL_DATE: '20261223',
        items: [{ matCode: '100000016', matDesc: 'Steel Re-bar', materialType: 'DEFECTIVE', qty: 1 }],
        approvals: { plantScmHead: { name: 'Plant SCM Head', date: '', APPROVAL_DATE: '20261222', status: 'APPROVED' } } };
      const before = JSON.stringify(raw);
      const [record] = parseGatePassList([raw], kind);
      expect(record.header).toMatchObject({ address: 'Repair Workshop', returnDate: '2026-12-24', gpLevel2Date: '2026-12-23' });
      const history = gatePassHistory(record);
      expect(history['plant-scm-head']).toMatchObject({ date: '2026-12-22' });
      const form = { gpNo: header.gpNo, rlNo: header.rlNo, plant: '', plantName: '', date: '', department: '', order: '', po: '', address: '', vehicle: '', purpose: '', returnDate: '', preparedBy: '' };
      const { container } = render(<GatePassPrint kind={kind} form={form} rows={record.items} history={history} details={record.header} />);
      expect(container).toHaveTextContent('Sending To: Repair Workshop');
      const scm = Array.from(container.querySelectorAll('td')).find(td => td.textContent?.includes('Plant SCM Head'))!;
      expect(scm).toHaveTextContent('Date: 22-12-2026');
      expect(container).toHaveTextContent('Material Code');
      expect(container).toHaveTextContent('Material Description');
      expect(container).toHaveTextContent('Material Condition');
      expect(container).toHaveTextContent('100000016');
      expect(container).toHaveTextContent('Steel Re-bar');
      expect(container).toHaveTextContent('DEFECTIVE');
      if (kind === 'RGP') expect(container).toHaveTextContent('EXPECTED DATE OF RETURN : 24-12-2026');
      else expect(container).not.toHaveTextContent('EXPECTED DATE OF RETURN');
      expect(container).not.toHaveTextContent('HOD User:');
      expect(container).not.toHaveTextContent('HOD Remarks:');
      expect(JSON.stringify(raw)).toBe(before);
    });
    it(`${kind} print falls back to a returned Plant SCM Head header date without inventing missing dates`, () => {
      const record = parseGatePassReply({ success: true, header: { gpType: kind, gpNo: '4000000008', gpLevel2Date: '20261223' }, approvals: [] }, kind);
      if (!record.ok) throw new Error(record.message);
      const form = { gpNo: '4000000008', rlNo: '', plant: '', plantName: '', date: '', department: '', order: '', po: '', address: '', vehicle: '', purpose: '', returnDate: '', preparedBy: '' };
      const { container } = render(<GatePassPrint kind={kind} form={form} rows={[]} history={emptyHistory()} details={record.header} />);
      const cells = Array.from(container.querySelectorAll('td'));
      expect(cells.find(td => td.textContent?.includes('Plant SCM Head'))).toHaveTextContent('Date: 23-12-2026');
      expect(cells.find(td => td.textContent?.includes('Store Incharge'))?.textContent).not.toMatch(/\d{2}-\d{2}-\d{4}/);
      expect(container).not.toHaveTextContent('Sending To: Repair Workshop');
    });
  }
  it('hides Prepared By and HOD User while keeping HOD name, date and remarks in the shared screen view', () => {
    const { container } = render(<SapDocumentPeople details={header} />);
    expect(container).not.toHaveTextContent('Prepared By:');
    expect(container).not.toHaveTextContent('HOD User:');
    expect(container).toHaveTextContent('HOD Name: 2001');
    expect(container).toHaveTextContent('HOD Date: 15-12-2026');
    expect(container).toHaveTextContent('HOD Remarks: Reviewed');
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