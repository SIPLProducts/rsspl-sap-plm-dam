import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import RgpCreateScreen from '@/pages/RgpCreateScreen';
import NrgpCreateScreen from '@/pages/NrgpCreateScreen';
import RgpChangeScreen from '@/pages/RgpChangeScreen';
import NrgpChangeScreen from '@/pages/NrgpChangeScreen';

const mocks = vi.hoisted(() => ({ save: vi.fn().mockResolvedValue({ success: true, message: 'Saved' }) }));
vi.mock('@/lib/notificationActionAlert', () => ({ showNotificationActionAlert: vi.fn() }));
vi.mock('@/lib/sapRgpChange', () => ({
  findRlDisplayConfig: () => ({ id: 'read' }), findRlChangeConfig: () => ({ id: 'write' }),
  rgpApprovalState: () => 'pending', submitRgpChange: mocks.save,
  fetchRgpRecord: async () => ({ rlNo: '1000000007', plant: '3750', plantName: 'Plant', department: 'Electrical', status: 'P', order: '', po: '', purpose: 'Repair', address: 'Vendor', vehicle: '', returnDate: '2026-12-15', remarks: '', passDate: '', reqDate: '', reqName: '', hodUser: '', hodName: '', hodDate: '', hodRemarks: '', rows: [{ code: '100', desc: 'Motor', qty: '2', uom: 'EA', equipmentNo: '', materialType: '' }] }),
}));
afterEach(() => { cleanup(); mocks.save.mockClear(); });
function open(element: React.ReactNode) { render(<MemoryRouter>{element}</MemoryRouter>); }
function materialTable() { return screen.getByText('Material Details (Name & Quantity)').parentElement?.parentElement?.querySelector('table'); }

for (const [type, Create, Change] of [['RGP', RgpCreateScreen, RgpChangeScreen], ['NRGP', NrgpCreateScreen, NrgpChangeScreen]] as const) {
  describe(type, () => {
    it('allows entering a second material through Add Row without overwriting the first', () => {
      open(<Create />);
      const table = materialTable();
      if (!table) throw new Error('Material table missing');
      fireEvent.change(table.querySelectorAll('tbody input')[1], { target: { value: 'Motor' } });
      fireEvent.click(screen.getByRole('button', { name: 'Add Row' }));
      fireEvent.change(table.querySelectorAll('tbody input')[8], { target: { value: 'Pump' } });
      expect(screen.getByDisplayValue('Motor')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Pump')).toBeInTheDocument();
    });
    it('saves both the fetched material and the user-added material through the existing Change contract', async () => {
      open(<Change />);
      fireEvent.change(screen.getByLabelText('Requisition Letter No.'), { target: { value: '1000000007' } });
      fireEvent.click(screen.getByRole('button', { name: 'Search' }));
      await screen.findByDisplayValue('Motor');
      fireEvent.click(screen.getByRole('button', { name: 'Add Row' }));
      const table = materialTable();
      if (!table) throw new Error('Material table missing');
      const fields = table.querySelectorAll('tbody input');
      fireEvent.change(fields[8], { target: { value: 'Pump' } });
      fireEvent.change(fields[13], { target: { value: '3' } });
      fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
      await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1));
      expect(mocks.save.mock.calls[0][3]).toEqual([
        { code: '100', desc: 'Motor', qty: '2', uom: 'EA', equipmentNo: '', materialType: '' },
        { code: '', desc: 'Pump', qty: '3', uom: '', equipmentNo: '', materialType: '' },
      ]);
      if (type === 'NRGP') expect(mocks.save.mock.calls[0][4]).toBe('NRGP');
    });
  });
}
