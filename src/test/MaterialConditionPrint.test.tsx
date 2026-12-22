import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, within } from '@testing-library/react';
import GatePassPrint from '@/components/gatepass/GatePassPrint';
import { emptyHistory, type GatePassForm } from '@/lib/gatePass';

afterEach(cleanup);
const form: GatePassForm = { gpNo: '4000000004', rlNo: '1000000020', plant: '', plantName: '', date: '', department: '', order: '', po: '', address: '', vehicle: '', purpose: '', returnDate: '', preparedBy: '' };

describe('Gate Pass Material Condition print values', () => {
  for (const kind of ['RGP', 'NRGP'] as const) {
    it(`${kind} prints each existing condition without altering or inventing values`, () => {
      const conditions = ['DEFECTIVE', 'REPAIRED', 'NEW', ''];
      const rows = conditions.map((materialType, i) => ({ code: String(i + 1), desc: `Material ${i + 1}`, uom: 'EA', qty: '1', remarks: '', materialType }));
      const { container } = render(<GatePassPrint kind={kind} form={form} rows={rows} history={emptyHistory()} />);
      const header = within(container).getByRole('columnheader', { name: 'Material Condition' });
      const table = header.closest('table')!;
      const column = Array.from(header.parentElement!.children).indexOf(header);
      const printed = Array.from(table.querySelectorAll('tbody tr')).map(row => row.children[column].textContent);
      expect(printed).toEqual(conditions);
      expect(rows.map(row => row.materialType)).toEqual(conditions);
      expect(container.textContent).not.toContain('Material Type');
    });
  }
});