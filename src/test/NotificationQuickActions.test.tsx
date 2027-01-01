import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Notifications from '@/pages/Notifications';
import { fetchNotificationDisplayData, type SapNotification } from '@/lib/sapNotifications';

const roleMock = vi.hoisted(() => ({ hasAccess: vi.fn(() => true) }));

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('@/lib/roles', () => ({
  useRole: () => ({ isReadOnly: false, hasAccess: roleMock.hasAccess }),
}));
vi.mock('@/lib/sapNotifications', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/sapNotifications')>(),
  fetchNotificationDisplayData: vi.fn(),
}));

const makeRow = (number: string, description: string, date: string, maintAct = ''): SapNotification => ({
  NotificationNumber: number,
  NotificationType: 'R1',
  Description: description,
  Priority: '1',
  Status: 'OSNO',
  FunctionalLocation: 'FL-1',
  Equipment: 'EQ-1',
  Plant: 'P1',
  WorkCenter: 'WC-1',
  PlannerGroup: 'PG-1',
  ReportedBy: 'Tester',
  ReportedDate: date,
  RequiredStartDate: '',
  RequiredEndDate: '',
  BreakdownIndicator: false,
  Notes: '',
  Items: [],
  SapResponse: { QMNUM: number, QMTXT: description, QMART: 'R1', QMDAT: date, ...(maintAct ? { maintAct } : {}) },
});

const CurrentPath = () => <output aria-label="current path">{useLocation().pathname}</output>;
const WorkOrderTarget = () => {
  const location = useLocation();
  const state = location.state as { fromNotification?: { NotificationNumber?: string; MaintenanceActivityType?: string; Malfunction?: Record<string, string> } } | null;
  return <>
    <output aria-label="work-order-prefill">{state?.fromNotification?.NotificationNumber}</output>
    <output aria-label="work-order-malfunction">{JSON.stringify(state?.fromNotification?.Malfunction)}</output>
    <output aria-label="work-order-maintenance-activity">{state?.fromNotification?.MaintenanceActivityType}</output>
  </>;
};

const renderPage = () => render(
  <MemoryRouter initialEntries={['/notifications']}>
    <CurrentPath />
    <Routes>
      <Route path="/notifications" element={<Notifications />} />
      <Route path="/notifications/:notificationNumber/display" element={<div>Notification display</div>} />
      <Route path="/notifications/:notificationNumber" element={<div>Notification change</div>} />
      <Route path="/work-orders/create" element={<WorkOrderTarget />} />
    </Routes>
  </MemoryRouter>,
);

const quickActions = () => screen.getByRole('group', { name: 'Quick Actions' });

beforeEach(() => {
  vi.mocked(fetchNotificationDisplayData).mockReset();
  roleMock.hasAccess.mockReset();
  roleMock.hasAccess.mockReturnValue(true);
  vi.mocked(fetchNotificationDisplayData).mockResolvedValue({
    rows: [
      makeRow('000000000001', 'First notification', '2026-12-30'),
      makeRow('000000000002', 'Second notification', '2026-12-31'),
    ],
    fields: [],
  });
});

afterEach(cleanup);

describe('Notification Actions quick actions', () => {
  it('moves quick actions into the action card and follows the selected notification', async () => {
    renderPage();
    await screen.findByText('First notification');

    expect(screen.queryByRole('columnheader', { name: 'Quick Actions' })).not.toBeInTheDocument();
    expect(within(screen.getByRole('table')).queryByRole('button', { name: /Display notification/ })).not.toBeInTheDocument();
    expect(within(quickActions()).getByRole('button', { name: 'Display notification' })).toBeDisabled();

    fireEvent.click(screen.getByText('Second notification'));
    await waitFor(() => expect(within(quickActions()).getByRole('button', { name: 'Display notification 2' })).toBeEnabled());
    expect(within(quickActions()).getByRole('button', { name: 'Change notification 2' })).toBeEnabled();
    expect(within(quickActions()).getByRole('button', { name: 'Work Order' })).toBeEnabled();

    fireEvent.click(screen.getByText('First notification'));
    await waitFor(() => expect(within(quickActions()).getByRole('button', { name: 'Display notification 1' })).toBeEnabled());
    expect(within(quickActions()).queryByRole('button', { name: 'Display notification 2' })).not.toBeInTheDocument();
  });

  it('keeps Display and Change navigation unchanged', async () => {
    renderPage();
    await screen.findByText('Second notification');
    fireEvent.click(screen.getByText('Second notification'));
    const display = await within(quickActions()).findByRole('button', { name: 'Display notification 2' });
    fireEvent.click(display);
    expect(screen.getByLabelText('current path')).toHaveTextContent('/notifications/000000000002/display');
  });

  it('keeps Work Order conversion pre-filled for the selected notification', async () => {
    renderPage();
    await screen.findByText('Second notification');
    fireEvent.click(screen.getByText('Second notification'));
    const workOrder = await within(quickActions()).findByRole('button', { name: 'Work Order' });
    fireEvent.click(workOrder);
    expect(screen.getByLabelText('current path')).toHaveTextContent('/work-orders/create');
    expect(screen.getByLabelText('work-order-prefill')).toHaveTextContent('000000000002');
  });

  it.each(['quick actions', 'details panel'])('hides Maint Act and transfers it through %s', async entry => {
    vi.mocked(fetchNotificationDisplayData).mockResolvedValue({
      rows: [makeRow('000000000001', 'First notification', '2026-12-30', '004')],
      fields: [],
    });
    renderPage();
    await screen.findByText('First notification');
    expect(screen.queryByRole('columnheader', { name: 'Maint Act' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('First notification'));
    if (entry === 'details panel') {
      fireEvent.click(await within(quickActions()).findByRole('button', { name: 'Open quick actions for 1' }));
      fireEvent.click(await screen.findByRole('button', { name: 'Convert to Work Order' }));
    } else {
      fireEvent.click(await within(quickActions()).findByRole('button', { name: 'Work Order' }));
    }
    expect(screen.getByLabelText('current path')).toHaveTextContent('/work-orders/create');
    expect(screen.getByLabelText('work-order-maintenance-activity')).toHaveTextContent('004');
  });

  it('opens the existing details panel from More', async () => {
    renderPage();
    await screen.findByText('Second notification');
    fireEvent.click(screen.getByText('Second notification'));
    const more = await within(quickActions()).findByRole('button', { name: 'Open quick actions for 2' });
    fireEvent.click(more);
    expect(await screen.findByRole('heading', { name: 'Notification 2' })).toBeInTheDocument();
  });

  it('keeps Change and Work Order hidden when the role lacks those permissions', async () => {
    roleMock.hasAccess.mockReturnValue(false);
    renderPage();
    await screen.findByText('Second notification');
    fireEvent.click(screen.getByText('Second notification'));
    await waitFor(() => expect(within(quickActions()).getByRole('button', { name: 'Display notification 2' })).toBeEnabled());
    expect(within(quickActions()).queryByRole('button', { name: 'Change notification 2' })).not.toBeInTheDocument();
    expect(within(quickActions()).queryByRole('button', { name: 'Work Order' })).not.toBeInTheDocument();
  });
});

it.each(['quick actions', 'details panel'])('hides the seven source columns and transfers them through %s', async entry => {
  const raw = { Breakdown: 'X', Strmlfndate: '2026-12-31', Endmlfndate: '2027-01-01', Strmlfntime: '14:08:27', Endmlfntime: '15:09:28', Downtime: 0, Unit: 'H' };
  const row = makeRow('000000000001', 'First notification', '2026-12-30', '004');
  Object.assign(row.SapResponse!, raw);
  vi.mocked(fetchNotificationDisplayData).mockResolvedValue({ rows: [row], fields: [] });
  renderPage();
  await screen.findByText('First notification');
  const headers = screen.getAllByRole('columnheader').map(header => header.textContent?.replace(/[^a-z0-9]/gi, '').toLowerCase());
  for (const key of Object.keys(raw)) expect(headers).not.toContain(key.toLowerCase());
  expect(row.SapResponse).toMatchObject(raw);
  fireEvent.click(screen.getByText('First notification'));
  if (entry === 'details panel') {
    fireEvent.click(await within(quickActions()).findByRole('button', { name: 'Open quick actions for 1' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Convert to Work Order' }));
  } else fireEvent.click(await within(quickActions()).findByRole('button', { name: 'Work Order' }));
  expect(JSON.parse(screen.getByLabelText('work-order-malfunction').textContent!)).toEqual({ MSAUS: 'X', AUSVN: '2026-12-31', AUSBS: '2027-01-01', AUZTV: '14:08:27', AUZTB: '15:09:28', AUSZT: '0', MAUEH: 'H' });
  expect(screen.getByLabelText('work-order-maintenance-activity')).toHaveTextContent('004');
});
