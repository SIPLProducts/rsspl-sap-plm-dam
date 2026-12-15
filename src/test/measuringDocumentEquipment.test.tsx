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

describe('Measuring Document equipment context', () => {
  it('still requires a measuring point when equipment is selected', () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Select equipment' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(mocks.detail).not.toHaveBeenCalled();
    expect(mocks.save).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('uses live F4 equipment and passes it to point help, then loads the selected point', async () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Select equipment' }));
    expect(screen.getByRole('textbox', { name: 'Equipment' })).toHaveValue('00010066');
    expect(screen.getByText('SAP Pump')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Search measuring point' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByLabelText('Equipment')).toHaveValue('00010066');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(mocks.points).toHaveBeenCalledWith('00010066', ''));
    fireEvent.click(await within(dialog).findByText('Bearing temperature'));
    await waitFor(() => expect(mocks.detail).toHaveBeenCalledWith('16'));
    expect(screen.getByRole('textbox', { name: 'Measuring point' })).toHaveValue('16');
    await screen.findByText('SAP Pump detail');
  });

  it('synchronizes equipment typed inside point help and clears outdated description', () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Select equipment' }));
    fireEvent.click(screen.getByRole('button', { name: 'Search measuring point' }));
    fireEvent.change(within(screen.getByRole('dialog')).getByLabelText('Equipment'), { target: { value: '00020077' } });
    expect(screen.getByRole('textbox', { name: 'Equipment' })).toHaveValue('00020077');
    expect(screen.queryByText('SAP Pump')).not.toBeInTheDocument();
  });

  it('keeps equipment optional and sends only existing document values to Save', async () => {
    mount();
    fireEvent.change(screen.getByRole('textbox', { name: 'Measuring point' }), { target: { value: '16' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByText('SAP Pump detail');
    const counterReading = screen.getAllByPlaceholderText('0.00')[0];
    if (!counterReading) throw new Error('Counter reading input missing');
    fireEvent.change(counterReading, { target: { value: '70' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({ point: '16', position: 'BEARING', shortText: '', reading: '70', afterTask: false }));
  });

  it('does not let an old point reply overwrite newly entered equipment', async () => {
    let resolve: (value: unknown) => void = () => undefined;
    mocks.detail.mockReturnValueOnce(new Promise(r => { resolve = r; }));
    mount();
    const point = screen.getByRole('textbox', { name: 'Measuring point' });
    fireEvent.change(point, { target: { value: '16' } });
    fireEvent.blur(point);
    fireEvent.change(screen.getByRole('textbox', { name: 'Equipment' }), { target: { value: 'NEW-EQUIPMENT' } });
    await act(async () => resolve({ found: true, detail, message: '' }));
    expect(screen.getByRole('textbox', { name: 'Equipment' })).toHaveValue('NEW-EQUIPMENT');
    expect(screen.queryByText('SAP Pump detail')).not.toBeInTheDocument();
  });

  it('ignores a point-list response after the equipment restriction changes', async () => {
    let resolve: (value: unknown[]) => void = () => undefined;
    const fetch = vi.fn().mockReturnValue(new Promise<unknown[]>(r => { resolve = r; }));
    render(<MeasuringPointF4Dialog initialEquipment="00010066" onEquipmentChange={() => undefined} onSelect={() => undefined} fetchPositions={fetch} />);
    fireEvent.click(screen.getByRole('button', { name: 'Search measuring point' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Continue' }));
    fireEvent.change(screen.getByLabelText('Equipment'), { target: { value: '00020077' } });
    await act(async () => resolve([{ position: 'OLD', description: 'Outdated result', category: 'M', point: '16' }]));
    expect(screen.queryByText('Outdated result')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Equipment')).toHaveValue('00020077');
  });
});