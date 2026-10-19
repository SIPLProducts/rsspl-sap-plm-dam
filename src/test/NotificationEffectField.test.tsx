import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CreateNotification from '@/pages/CreateNotification';
import { TooltipProvider } from '@/components/ui/tooltip';
import { fetchSapConfigs, findActiveConfig, loadSapConfigs } from '@/lib/sapConfig';
import { callCreateNotification } from '@/lib/sapNotificationCreate';
import { callNotificationDisplay, getNotificationConfig } from '@/lib/sapNotifications';
import { callChangeNotification } from '@/lib/sapNotificationChange';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() } }));
vi.mock('@/lib/sapConfig', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/sapConfig')>();
  return { ...actual, fetchSapConfigs: vi.fn().mockResolvedValue([]), loadSapConfigs: vi.fn().mockReturnValue([]), findActiveConfig: vi.fn() };
});
vi.mock('@/lib/sapNotifications', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/sapNotifications')>(), getNotificationConfig: vi.fn(), callNotificationDisplay: vi.fn(),
}));
vi.mock('@/lib/sapFunctionalLocationF4', () => ({ fetchFunctionalLocationF4Options: vi.fn().mockResolvedValue([]) }));
vi.mock('@/lib/sapNotificationCauseF4', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/sapNotificationCauseF4')>(), fetchNotificationCauseF4: vi.fn().mockResolvedValue({ groups: [] }),
}));
vi.mock('@/lib/sapNotificationTechnicalObjectFetch', () => ({ fetchNotificationTechnicalObject: vi.fn().mockResolvedValue(null) }));
vi.mock('@/lib/sapNotificationCreate', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/sapNotificationCreate')>();
  const body = JSON.stringify({ STATUS: 'TRUE', MESSAGE: 'Notification 110000000470 created successfully.', NOTIFICATION_NUMBER: '110000000470' });
  return { ...actual, callCreateNotification: vi.fn(async (_config: unknown, payload: unknown) => ({
    status: 200, headers: {}, body, business: actual.getSapCreateNotificationBusinessResult(body), payload,
  })) };
});
vi.mock('@/lib/sapNotificationChange', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/sapNotificationChange')>(),
  callChangeNotification: vi.fn().mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify([{ STATUS: 'S', MSGTXT: 'Updated' }]) }),
}));

const createConfig = {
  id: 'create', name: 'Create Notification', status: 'Active', method: 'POST', endpointPath: '/dam/notification/notification',
  bodyRootKey: '',
  bodyTemplate: JSON.stringify({ ACTION: 'CREATE', QMART: 'R1', QMTXT: 'Template sample text', QMDAT: '', MZEIT: '', EFFECT: '2', ENDMLFNDATE: '', LONG_TEXT: 'Template sample long text' }),
  fields: [{ sapParameter: 'EFFECT', uiFieldName: 'EFFECT', dataType: 'String', required: false }],
};

function openCreate() {
  return render(<TooltipProvider>
    <MemoryRouter initialEntries={[{ pathname: '/notifications/create' }]}>
      <Routes>
        <Route path="/notifications/create" element={<CreateNotification />} />
        <Route path="/notifications" element={<div>Notifications list</div>} />
      </Routes>
    </MemoryRouter>
  </TooltipProvider>);
}

function openMalfunctionData() {
  fireEvent.mouseDown(screen.getByRole('tab', { name: /^Malfunction Data$/ }), { button: 0, ctrlKey: false });
}

async function savedPayload() {
  fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
  await waitFor(() => expect(callCreateNotification).toHaveBeenCalled());
  return vi.mocked(callCreateNotification).mock.calls[0][1] as Record<string, unknown>;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(findActiveConfig).mockReturnValue(undefined);
  vi.mocked(loadSapConfigs).mockReturnValue([createConfig] as ReturnType<typeof loadSapConfigs>);
  vi.mocked(fetchSapConfigs).mockResolvedValue([]);
});

describe('Notification Effect field', () => {
  it('shows Effect beside Reported By, retains it across tabs and sends the entered value', async () => {
    openCreate();
    fireEvent.change(screen.getByPlaceholderText('Enter notification type'), { target: { value: 'R1' } });
    fireEvent.change(screen.getByPlaceholderText('Describe the issue'), { target: { value: 'Pump test' } });
    const cell = (element: HTMLElement) => element.parentElement?.parentElement;
    const effect = screen.getByLabelText('Effect');
    expect(cell(effect)?.previousElementSibling).toBe(screen.getByLabelText('Reported By (QMNAM)').parentElement);
    fireEvent.change(effect, { target: { value: '3' } });
    openMalfunctionData();
    expect(screen.queryByLabelText('Effect')).not.toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^General Information$/ }), { button: 0, ctrlKey: false });
    expect(screen.getByLabelText('Effect')).toHaveValue('3');
    const payload = await savedPayload();
    expect(payload.EFFECT).toBe('3');
    expect(payload.QMART).toBe('R1');
    expect(payload.QMTXT).toBe('Pump test');
  });

  it('sends an empty Effect when the box is left empty instead of the saved sample', async () => {
    openCreate();
    fireEvent.change(screen.getByPlaceholderText('Enter notification type'), { target: { value: 'R1' } });
    fireEvent.change(screen.getByPlaceholderText('Describe the issue'), { target: { value: 'Pump test' } });
    const payload = await savedPayload();
    expect(payload.EFFECT).toBe('');
  });
  it('selects a start date through the calendar and saves date/time under the existing keys', async () => {
    openCreate();
    fireEvent.change(screen.getByPlaceholderText('Enter notification type'), { target: { value: 'R1' } });
    fireEvent.change(screen.getByPlaceholderText('Describe the issue'), { target: { value: 'Date test' } });
    fireEvent.click(screen.getByLabelText('Notification Start Date (QMDAT)'));
    const day = screen.getByRole('grid').querySelector<HTMLButtonElement>('button[name="day"]:not(.day-outside)');
    if (!day) throw new Error('Missing selectable calendar day');
    fireEvent.click(day);
    const label = screen.getByLabelText('Notification Start Date (QMDAT)').textContent;
    expect(label).not.toContain('Pick a date');
    fireEvent.change(screen.getByLabelText('Notification Start Time (MZEIT)'), { target: { value: '09:30:15' } });
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    openMalfunctionData();
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^General Information$/ }), { button: 0, ctrlKey: false });
    expect(screen.getByLabelText('Notification Start Date (QMDAT)').textContent).toBe(label);
    expect(screen.getByLabelText('Notification Start Time (MZEIT)')).toHaveValue('09:30:15');
    const payload = await savedPayload();
    expect(payload.QMDAT).toMatch(/^\d{8}$/);
    expect(payload.MZEIT).toBe('093015');
  });
  it('hydrates existing start fields and Effect in Edit and saves changes inside the configured CHANGE shape', async () => {
    const config = { ...createConfig, id: 'change', name: 'Change Notification', method: 'PUT', bodyTemplate: JSON.stringify({ CHANGE: { QMNUM: '', QMTXT: '', QMDAT: '', MZEIT: '', EFFECT: '' } }) };
    vi.mocked(loadSapConfigs).mockReturnValue([config] as ReturnType<typeof loadSapConfigs>);
    vi.mocked(findActiveConfig).mockReturnValue(config as ReturnType<typeof findActiveConfig>);
    vi.mocked(getNotificationConfig).mockResolvedValue({ id: 'get', method: 'GET' } as Awaited<ReturnType<typeof getNotificationConfig>>);
    vi.mocked(callNotificationDisplay).mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: '456', QMART: 'R1', QMTXT: 'Live description', QMDAT: '20261012', MZEIT: '081530', EFFECT: '4' }]) });
    render(<TooltipProvider><MemoryRouter initialEntries={['/notifications/456']}><Routes><Route path="/notifications/:notificationNumber" element={<CreateNotification />} /><Route path="/notifications" element={<div>Notifications list</div>} /></Routes></MemoryRouter></TooltipProvider>);
    await waitFor(() => expect(screen.getByLabelText('Effect')).toHaveValue('4'));
    expect(screen.getByLabelText('Notification Start Date (QMDAT)')).toHaveTextContent('October 12th, 2026');
    expect(screen.getByLabelText('Notification Start Time (MZEIT)')).toHaveValue('08:15:30');
    fireEvent.click(screen.getByLabelText('Notification Start Date (QMDAT)'));
    const firstDay = screen.getByRole('grid').querySelector<HTMLButtonElement>('button[name="day"]:not(.day-outside)');
    if (!firstDay) throw new Error('Missing selectable calendar day');
    fireEvent.click(firstDay);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    fireEvent.change(screen.getByLabelText('Effect'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Notification Start Time (MZEIT)'), { target: { value: '10:20:30' } });
    fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
    await waitFor(() => expect(callChangeNotification).toHaveBeenCalledTimes(1));
    const payload = vi.mocked(callChangeNotification).mock.calls[0][1] as { CHANGE: Record<string, unknown> };
    expect(payload.CHANGE).toMatchObject({ QMNUM: '456', QMDAT: '20261001', MZEIT: '102030', EFFECT: '' });
  });
});
