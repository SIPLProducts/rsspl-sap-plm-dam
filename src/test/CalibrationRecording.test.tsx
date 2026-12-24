import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { CalibrationRecordingWorkspace } from '@/components/calibration/CalibrationRecordingWorkspace';
import type { CalibrationLot } from '@/components/calibration/calibrationRecordingData';

const lotFixture: CalibrationLot = {
  plant: '3750', inspectionLot: '140000000014', lotCreatedDate: '2026-12-09',
  orderNo: '240000000021', orderDescription: 'Calibration of pressure transmitter',
  equipmentNo: '10000136', equipmentDescription: 'Pressure transmitter',
  testEquipment: 'Master gauge 487', lotStatus: 'REL', completionDate: '2026-12-09',
  udCode: '', valuation: '',
  characteristics: [{ number: '10', characteristics: 'Pressure_4MA', specifications: '3.96 .. 4.04 mA', inspect: '2',
    values: [{ number: '1', measuredValue: '4.02', originalValue: '4.02', valuation: 'Accepted', unit: 'UP', description: 'Upwards' }] }],
};

vi.mock('@/lib/userManagementService', () => ({ fetchPlants: async () => ({ ok: true, plants: [{ code: '3750', name: 'Plant 3750' }] }) }));
const loadCharacteristics = async () => lotFixture.characteristics;
const loadSplit = async () => lotFixture.characteristics[0].values;
const loadDecision = async () => ({ inspectionLot: lotFixture.inspectionLot, orderNo: lotFixture.orderNo, equipmentNo: lotFixture.equipmentNo, equipmentDescription: lotFixture.equipmentDescription, plant: lotFixture.plant, completionDate: lotFixture.completionDate, systemDate: '2026-12-08', udDone: '', udCode: '', valuation: '', codes: [{ code: 'A', text: 'Accepted', valuation: 'Accepted' }], unmappedCodes: false });
afterEach(cleanup);
it('uses the chosen filters and populates clicked lot characteristics and single values', async () => {
  const loadLots = vi.fn().mockResolvedValue([lotFixture]);
  render(<MemoryRouter><CalibrationRecordingWorkspace loadSplit={loadSplit} loadCharacteristics={loadCharacteristics} loadLots={loadLots} /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Plant'), { target: { value: '3750' } });
  fireEvent.change(screen.getByLabelText('From Date'), { target: { value: '01-12-2026' } });
  fireEvent.blur(screen.getByLabelText('From Date'));
  fireEvent.change(screen.getByLabelText('To Date'), { target: { value: '09-12-2026' } });
  fireEvent.blur(screen.getByLabelText('To Date'));
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  expect(loadLots).toHaveBeenCalledWith({ plant: '3750', fromDate: '01-12-2026', toDate: '09-12-2026', inspectionType: '14' });
  fireEvent.click(await screen.findByRole('button', { name: '140000000014' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Split' }));
  expect(await screen.findByLabelText('Measured Value 10 1')).toHaveValue('4.02');
  fireEvent.change(screen.getByLabelText('Measured Value 10 1'), { target: { value: '4.03' } });
  expect(screen.getByLabelText('Measured Value 10 1')).toHaveValue('4.03');
  expect(lotFixture.characteristics[0].values[0].measuredValue).toBe('4.02');
});
it('populates Usage Decision from the selected lot and retains decision edits', async () => {
  render(<MemoryRouter><CalibrationRecordingWorkspace loadSplit={loadSplit} decision loadCharacteristics={loadCharacteristics} loadDecision={loadDecision} loadLots={async () => [lotFixture]} /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  fireEvent.click(await screen.findByRole('button', { name: '140000000014' }));
  expect(screen.getByLabelText('Equipment No')).toHaveValue('10000136');
  expect(screen.queryByLabelText('Usage Decision Completed')).toBeNull();
  await waitFor(() => expect(screen.getByLabelText('Completion Date')).toHaveValue('09-12-2026'));
  fireEvent.change(screen.getByLabelText('UD Code'), { target: { value: 'A' } });
  expect(screen.getByLabelText('UD Code')).toHaveValue('A');
  fireEvent.click(screen.getByRole('button', { name: 'Result Recording View' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Split' }));
  expect(await screen.findByLabelText('Measured Value 10 1')).toHaveValue('4.02');
});
it('does not invent SAP results or enable writes without APIs', async () => {
  render(<MemoryRouter><CalibrationRecordingWorkspace loadSplit={loadSplit} /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
  await waitFor(() => expect(screen.queryByRole('button', { name: '140000000014' })).not.toBeInTheDocument());
});
it('ignores late details when the filters change', async () => {
  let complete: ((value: typeof lotFixture.characteristics) => void) | undefined;
  const detail = new Promise<typeof lotFixture.characteristics>(resolve => { complete = resolve; });
  render(<MemoryRouter><CalibrationRecordingWorkspace loadSplit={loadSplit} loadLots={async () => [lotFixture]} loadCharacteristics={() => detail} /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  fireEvent.click(await screen.findByRole('button', { name: lotFixture.inspectionLot }));
  fireEvent.change(screen.getByLabelText('Plant'), { target: { value: '3000' } });
  complete?.(lotFixture.characteristics);
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Split' })).not.toBeInTheDocument());
});
it('fetches result recording only when its view button is used', async () => {
  const details = vi.fn(loadCharacteristics);
  render(<MemoryRouter><CalibrationRecordingWorkspace loadSplit={loadSplit} decision loadLots={async () => [lotFixture]} loadDecision={loadDecision} loadCharacteristics={details} /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  fireEvent.click(await screen.findByRole('button', { name: lotFixture.inspectionLot }));
  await waitFor(() => expect(screen.queryByLabelText('System Date')).toBeNull());
  expect(details).not.toHaveBeenCalled();
  expect(screen.getByLabelText('UD Code')).toHaveValue('');
  fireEvent.change(screen.getByLabelText('UD Code'), { target: { value: 'A' } });
  expect(screen.getByLabelText('Valuation')).toHaveValue('Accepted');
  fireEvent.click(screen.getByRole('button', { name: 'Result Recording View' }));
  await screen.findByRole('button', { name: 'Split' });
  expect(details).toHaveBeenCalledTimes(1);
  expect(details).toHaveBeenCalledWith(lotFixture.inspectionLot, '0010');
});

it('shows only UD Submit on Usage Decision', async () => {
  render(<MemoryRouter><CalibrationRecordingWorkspace loadSplit={loadSplit} decision loadCharacteristics={loadCharacteristics} loadDecision={loadDecision} loadLots={async () => [lotFixture]} /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  fireEvent.click(await screen.findByRole('button', { name: lotFixture.inspectionLot }));
  expect(screen.getByRole('button', { name: 'UD Submit' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
});

it('Split calls SAP with the selected lot and the row Char No and shows the returned units', async () => {
  const split = vi.fn().mockResolvedValue([{ number: '1', measuredValue: '', originalValue: '', valuation: '', unit: 'UP', description: 'Upwards' }, { number: '2', measuredValue: '', originalValue: '', valuation: '', unit: 'DOWN', description: 'Downwards' }]);
  render(<MemoryRouter><CalibrationRecordingWorkspace loadSplit={split} loadLots={async () => [lotFixture]} loadCharacteristics={async () => lotFixture.characteristics.map(c => ({ ...c, values: [] }))} /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  fireEvent.click(await screen.findByRole('button', { name: lotFixture.inspectionLot }));
  fireEvent.click(await screen.findByRole('button', { name: 'Split' }));
  expect(await screen.findByText('Downwards')).toBeInTheDocument();
  expect(split).toHaveBeenCalledWith('140000000014', '10');
});

it('reuses automatically loaded recorded measurements and retains edits across Close and Split', async () => {
  const split = vi.fn(loadSplit);
  render(<MemoryRouter><CalibrationRecordingWorkspace loadSplit={split} loadLots={async () => [lotFixture]} loadCharacteristics={loadCharacteristics} /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  fireEvent.click(await screen.findByRole('button', { name: lotFixture.inspectionLot }));
  fireEvent.click(await screen.findByRole('button', { name: 'Split' }));
  expect(await screen.findByLabelText('Measured Value 10 1')).toHaveValue('4.02');
  fireEvent.change(screen.getByLabelText('Measured Value 10 1'), { target: { value: '4.03' } });
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  fireEvent.click(screen.getByRole('button', { name: 'Split' }));
  expect(screen.getByLabelText('Measured Value 10 1')).toHaveValue('4.03');
  expect(split).not.toHaveBeenCalled();
});
