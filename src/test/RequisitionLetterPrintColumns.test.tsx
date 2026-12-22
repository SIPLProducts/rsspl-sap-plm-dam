import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import RgpDisplayScreen from '@/pages/RgpDisplayScreen';
import NrgpDisplayScreen from '@/pages/NrgpDisplayScreen';

const mocks = vi.hoisted(() => ({ letterFetch: vi.fn() }));
vi.mock('@/lib/sapConfig', async importOriginal => ({ ...await importOriginal<object>(), fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}) }));
vi.mock('@/components/shared/RlRecordList', () => ({ RlRecordList: () => <div>Letter list</div> }));
vi.mock('@/lib/sapRgpChange', () => ({
  findRlDisplayConfig: () => ({ id: 'test' }),
  fetchRgpRecord: mocks.letterFetch,
  fetchRgpRecords: async () => [],
  rgpApprovalState: () => 'pending',
  findRlChangeConfig: vi.fn(),
  submitRgpChange: vi.fn(),
}));

const record = {
  rlNo: '1000000020', plant: '3750', plantName: 'Test Plant', department: 'Electrical', status: 'P',
  order: '', po: '', purpose: 'Repair', address: 'Vendor', vehicle: '', returnDate: '2026-12-15',
  remarks: '', passDate: '', reqDate: '', reqName: '', hodUser: '', hodName: '', hodDate: '', hodRemarks: '',
  rows: [{ code: '3000000001', desc: 'Cable', uom: 'MTR', qty: '1', equipmentNo: '10000136', materialType: 'DEFECTIVE' }],
};

function open(element: React.ReactNode, path: string) {
  render(<MemoryRouter initialEntries={[path]}><Routes><Route path={path} element={element} /></Routes></MemoryRouter>);
}

afterEach(cleanup);
beforeEach(() => { mocks.letterFetch.mockReset().mockResolvedValue({ ...record }); });

describe('Requisition Letter print form columns', () => {
  for (const [type, Display] of [['rgp', RgpDisplayScreen], ['nrgp', NrgpDisplayScreen]] as const) {
    it(`${type} print letter shows Material Condition and its existing value while omitting Equipment No.`, async () => {
      open(<Display />, `/gate-pass/${type}/display`);
      fireEvent.change(screen.getByLabelText('Requisition Letter No.'), { target: { value: '1000000020' } });
      fireEvent.click(screen.getByRole('button', { name: 'Search' }));
      await waitFor(() => expect(screen.getByRole('button', { name: 'Print' })).toBeEnabled());

      const letter = document.getElementById('rgp-letter');
      expect(letter).not.toBeNull();
      const letterText = letter!.textContent ?? '';
      expect(letterText).toContain('Material Code');
      expect(letterText).toContain('Cable');
      expect(letterText).toContain('MTR');
      expect(letterText).not.toContain('Equipment No.');
      expect(letterText).toContain('Material Condition');
      expect(letterText).not.toContain('Material Type');
      expect(letterText).not.toContain('10000136');
      expect(letterText).toContain('DEFECTIVE');

      expect(screen.getByText('Equipment No.')).toBeInTheDocument();
      expect(screen.getAllByText('Material Condition')).toHaveLength(2);
      expect(within(letter!).getByRole('cell', { name: 'DEFECTIVE' })).toBeInTheDocument();
      expect(screen.getByText('10000136')).toBeInTheDocument();
      expect(screen.getAllByText('DEFECTIVE')).toHaveLength(2);
    });
  }
});
