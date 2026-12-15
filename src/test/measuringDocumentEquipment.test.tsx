import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CreateMeasuringDocument from '@/pages/CreateMeasuringDocument';
import { MeasuringPointF4Dialog } from '@/components/measuring/MeasuringPointF4Dialog';

const mocks = vi.hoisted(() => ({ points: vi.fn(), detail: vi.fn(), save: vi.fn(), alert: vi.fn() }));
vi.mock('@/lib/sapMeasuringEquipmentPoints', () => ({ fetchMeasuringEquipmentPoints: mocks.points }));
vi.mock('@/lib/sapMeasuringPointFetch', () => ({ fetchMeasuringPoint: mocks.detail }));
vi.mock('@/lib/sapMeasuringDocumentCreate', () => ({ createMeasuringDocument: mocks.save, pickMeasuringReading: (counter: string, reading: string) => counter.trim() || reading.trim() }));
vi.mock('sweetalert2', () => ({ default: { fire: mocks.alert } }));
vi.mock('@/components/shared/SapF4PickerButton', () => ({
  workOrderF4Label: () => 'Equipment',
  SapF4PickerButton: ({ onSelect }: { onSelect: (value: string, text: string) => void }) => <button type="button" onClick={() => onSelect('00010066', 'SAP Pump')}>Select equipment</button>,
}));

const detail = { position: 'BEARING', characteristic: '', unit: '', equipment: '00010066', equipmentText: 'SAP Pump detail', category: 'M' };
const mount = () => render(<MemoryRouter><CreateMeasuringDocument /></MemoryRouter>);
beforeEach(() => {
  vi.clearAllMocks();
  mocks.points.mockResolvedValue([{ position: 'BEARING', description: 'Bearing temperature', category: 'M', point: '16' }]);
  mocks.detail.mockResolvedValue({ found: true, detail, message: '' });
  mocks.save.mockResolvedValue({ success: false, message: 'Controlled reply', documentNumber: '' });
  mocks.alert.mockResolvedValue({});
});
afterEach(cleanup);

const selectEquipment = () => fireEvent.click(screen.getByRole('button', { name: 'Select equipment' }));
const pickPoint = async () => {
  fireEvent.click(await screen.findByText('Bearing temperature'));
  await screen.findByText('SAP Pump detail');
};

describe('Measuring Document equipment context', () => {
  it('automatically fetches once with the selected equipment and loads the chosen point details', async () => {
    mount(); selectEquipment();
    await waitFor(() => expect(mocks.points).toHaveBeenCalledTimes(1));
    expect(mocks.points).toHaveBeenCalledWith('00010066', '');
    expect(mocks.detail).not.toHaveBeenCalled();
    await pickPoint();
    expect(screen.getByRole('textbox', { name: 'Measuring point' })).toHaveValue('16');
    expect(mocks.detail).toHaveBeenCalledWith('16');
    expect(mocks.points).toHaveBeenCalledTimes(1);
  });

  it('still requires a point when the automatic result list is dismissed', async () => {
    mount(); selectEquipment();
    await screen.findByText('Bearing temperature');
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(mocks.detail).not.toHaveBeenCalled();
    expect(mocks.save).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('fetches typed equipment only on commit and does not repeat on Enter then blur', async () => {
    mount();
    const input = screen.getByRole('textbox', { name: 'Equipment' });
    fireEvent.change(input, { target: { value: '00010066' } });
    expect(mocks.points).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.blur(input);
    await screen.findByText('Bearing temperature');
    expect(mocks.points).toHaveBeenCalledTimes(1);
    expect(mocks.points).toHaveBeenCalledWith('00010066', '');
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('does not fetch blank equipment on commit', () => {
    mount();
    const input = screen.getByRole('textbox', { name: 'Equipment' });
    fireEvent.change(input, { target: { value: ' ' } });
    fireEvent.blur(input); fireEvent.keyDown(input, { key: 'Enter' });
    expect(mocks.points).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('clears the old point and fetches a different equipment list on blur', async () => {
    mount(); selectEquipment(); await pickPoint();
    mocks.points.mockResolvedValueOnce([{ position: 'MOTOR', description: 'Motor temperature', category: 'M', point: '36' }]);
    mocks.detail.mockResolvedValueOnce({ found: true, detail: { ...detail, equipment: '00020077', equipmentText: 'Motor detail', position: 'MOTOR' }, message: '' });
    const input = screen.getByRole('textbox', { name: 'Equipment' });
    fireEvent.change(input, { target: { value: '00020077' } });
    expect(screen.getByRole('textbox', { name: 'Measuring point' })).toHaveValue('');
    fireEvent.blur(input);
    fireEvent.click(await screen.findByText('Motor temperature'));
    await screen.findByText('Motor detail');
    expect(mocks.points).toHaveBeenLastCalledWith('00020077', '');
    expect(mocks.detail).toHaveBeenLastCalledWith('36');
    expect(screen.getByRole('textbox', { name: 'Measuring point' })).toHaveValue('36');
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('reuses fetched results when reopening point F4 without another request', async () => {
    mount(); selectEquipment(); await pickPoint();
    fireEvent.click(screen.getByRole('button', { name: 'Search measuring point' }));
    await screen.findByText('Bearing temperature');
    expect(mocks.points).toHaveBeenCalledTimes(1);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('textbox', { name: 'Measuring point' })).toHaveValue('16');
  });

  it('keeps restrictions and synchronizes equipment typed inside point help', async () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Search measuring point' }));
    fireEvent.change(within(screen.getByRole('dialog')).getByLabelText('Equipment'), { target: { value: '00020077' } });
    expect(screen.getByLabelText('Equipment', { selector: 'input[aria-label]' })).toHaveValue('00020077');
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Continue' }));
    expect(mocks.points).toHaveBeenCalledWith('00020077', '');
    await screen.findByText('Bearing temperature');
  });

  it('shows an empty automatic list and retries with the same equipment', async () => {
    mocks.points.mockResolvedValueOnce([]);
    mount(); selectEquipment();
    await screen.findByText('No entries found');
    expect(screen.getByRole('textbox', { name: 'Measuring point', hidden: true })).toHaveValue('');
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Retry' }));
    await pickPoint();
    expect(mocks.points).toHaveBeenNthCalledWith(2, '00010066', '');
  });

  it('retains equipment and retries after an automatic search failure', async () => {
    mocks.points.mockRejectedValueOnce(new Error('Controlled search failure'));
    mount(); selectEquipment();
    await screen.findByText('Controlled search failure');
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Retry' }));
    await pickPoint();
    expect(mocks.points).toHaveBeenNthCalledWith(2, '00010066', '');
  });

  it('ignores late results after dismissing the automatic list and changing equipment', async () => {
    let resolve: (value: unknown[]) => void = () => undefined;
    mocks.points.mockReturnValueOnce(new Promise<unknown[]>(r => { resolve = r; }));
    mount(); selectEquipment();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));
    const input = screen.getByRole('textbox', { name: 'Equipment' });
    fireEvent.change(input, { target: { value: '00020077' } }); fireEvent.blur(input);
    await screen.findByText('Bearing temperature');
    await act(async () => resolve([{ position: 'OLD', description: 'Old equipment result', category: 'M', point: '99' }]));
    expect(screen.queryByText('Old equipment result')).not.toBeInTheDocument();
    expect(mocks.points).toHaveBeenLastCalledWith('00020077', '');
  });

  it('does not reopen a dismissed dialog when its pending request finishes', async () => {
    let resolve: (value: unknown[]) => void = () => undefined;
    mocks.points.mockReturnValueOnce(new Promise<unknown[]>(r => { resolve = r; }));
    mount(); selectEquipment();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));
    await act(async () => resolve([{ position: 'OLD', description: 'Dismissed result', category: 'M', point: '16' }]));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('Dismissed result')).not.toBeInTheDocument();
  });

  it('keeps equipment optional and sends only existing document values to Save', async () => {
    mount();
    fireEvent.change(screen.getByRole('textbox', { name: 'Measuring point' }), { target: { value: '16' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByText('SAP Pump detail');
    const input = screen.getAllByPlaceholderText('0.00')[0];
    if (!input) throw new Error('Counter reading input missing');
    fireEvent.change(input, { target: { value: '70' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({ point: '16', position: 'BEARING', shortText: '', reading: '70', afterTask: false }));
    expect(mocks.points).not.toHaveBeenCalled();
  });

  it('does not let an old point reply overwrite newly entered equipment', async () => {
    let resolve: (value: unknown) => void = () => undefined;
    mocks.detail.mockReturnValueOnce(new Promise(r => { resolve = r; }));
    mount();
    const point = screen.getByRole('textbox', { name: 'Measuring point' });
    fireEvent.change(point, { target: { value: '16' } }); fireEvent.blur(point);
    fireEvent.change(screen.getByRole('textbox', { name: 'Equipment' }), { target: { value: 'NEW-EQUIPMENT' } });
    await act(async () => resolve({ found: true, detail, message: '' }));
    expect(screen.getByRole('textbox', { name: 'Equipment' })).toHaveValue('NEW-EQUIPMENT');
    expect(screen.queryByText('SAP Pump detail')).not.toBeInTheDocument();
  });

  it('invalidates an in-flight manual restriction search after Back', async () => {
    let resolve: (value: unknown[]) => void = () => undefined;
    const fetch = vi.fn().mockReturnValue(new Promise<unknown[]>(r => { resolve = r; }));
    render(<MeasuringPointF4Dialog initialEquipment="00010066" onEquipmentChange={() => undefined} onSelect={() => undefined} fetchPositions={fetch} />);
    fireEvent.click(screen.getByRole('button', { name: 'Search measuring point' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Continue' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Back' }));
    fireEvent.change(screen.getByLabelText('Equipment'), { target: { value: '00020077' } });
    await act(async () => resolve([{ position: 'OLD', description: 'Outdated result', category: 'M', point: '16' }]));
    expect(screen.queryByText('Outdated result')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Equipment')).toHaveValue('00020077');
  });
});
