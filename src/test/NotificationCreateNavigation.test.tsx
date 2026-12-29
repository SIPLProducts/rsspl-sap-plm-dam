import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Link } from 'react-router-dom';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { callNotificationDisplay } from '@/lib/sapNotifications';
import { currentDateTimeDefaults } from '@/lib/notificationDateDefaults';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('@/components/ui/sonner', () => ({ Toaster: () => null }));
vi.mock('@/components/AuthGate', () => ({ AuthGate: ({ children }: any) => children }));
vi.mock('@/components/layout/AppLayout', () => ({ AppLayout: ({ children }: any) => <>
  <Link to="/notifications/create">New notification</Link>
  <Link to="/notifications/create?eq=QR123&fl=QRLOCATION&plant=3750">QR notification</Link>
  <Link to="/notifications/456">Change record</Link>{children}
</> }));
vi.mock('@/lib/roles', () => ({ useRole: () => ({ isReadOnly: false, hasAccess: () => true, meta: { name: 'Admin' } }) }));
vi.mock('@/lib/sapConfig', async original => ({
  ...await original<typeof import('@/lib/sapConfig')>(),
  fetchSapConfigs: vi.fn().mockResolvedValue([]), fetchSapSystems: vi.fn().mockResolvedValue([]),
  fetchMiddlewareSettings: vi.fn().mockResolvedValue(null), findActiveConfig: () => undefined,
  loadSapConfigs: () => [
    { id: 'create', name: 'Create Notification', method: 'POST', status: 'Active', fields: [], endpointPath: '/dam/notification/notification', bodyTemplate: JSON.stringify({ QMART: '', QMTXT: '', TASK: [{ ITEM_SORT_NO: '', TASK_SORT_NO: '', TASK_TEXT: '' }], CAUSE: [{ ITEM_SORT_NO: '', CAUSETEXT: '' }], ACTIVITY: [{ ITEM_SORT_NO: '', ACT_SORT_NO: '', ACTTEXT: '' }] }) },
    { id: 'change', name: 'Change Notification', method: 'PUT', status: 'Active', fields: [], endpointPath: '/dam/notification/notification', bodyTemplate: JSON.stringify({ CHANGE: { QMNUM: '', QMTXT: '', TASK: [{ ITEM_SORT_NO: '', TASK_SORT_NO: '', TASK_TEXT: '' }], CAUSE: [{ ITEM_SORT_NO: '', CAUSETEXT: '' }], ACTIVITY: [{ ITEM_SORT_NO: '', ACT_SORT_NO: '', ACTTEXT: '' }] } }) },
  ],
}));
vi.mock('@/lib/sapNotifications', async original => ({
  ...await original<typeof import('@/lib/sapNotifications')>(),
  getNotificationConfig: vi.fn().mockResolvedValue({ id: 'get', method: 'GET' }), callNotificationDisplay: vi.fn(),
}));
vi.mock('@/lib/sapFunctionalLocationF4', () => ({ fetchFunctionalLocationF4Options: vi.fn().mockResolvedValue([]) }));
vi.mock('@/lib/sapNotificationCauseF4', async original => ({ ...await original<typeof import('@/lib/sapNotificationCauseF4')>(), fetchNotificationCauseF4: vi.fn().mockResolvedValue({ groups: [] }) }));

const row = { QMNUM: '456', QMART: 'M2', QMTXT: 'Old notification', EQUNR: 'OLD123', TPLNR: 'OLDLOCATION', QMDAT: '2020-01-01', MZEIT: '12:00:00', LTRMN: '2020-01-02', MSAUS: 'X',
  ITEMS: [{ QLFDPOS: '1', FETXT: 'Old item' }], CAUSE: [{ ITEM_SORT_NO: '1', CAUSETEXT: 'Old cause' }], TASK: [{ ITEM_SORT_NO: '1', TASK_SORT_NO: '0001', TASK_TEXT: 'Old task' }], ACTIVITY: [{ ITEM_SORT_NO: '1', ACT_SORT_NO: '0001', ACTTEXT: 'Old activity' }] };
const reply = { status: 200, headers: {}, body: JSON.stringify([row]) };
const tab = (name: string) => fireEvent.mouseDown(screen.getByRole('tab', { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }), { button: 0, ctrlKey: false });
const fresh = async () => {
  await screen.findByRole('heading', { name: 'Create Notification' });
  expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('');
  expect(screen.getByLabelText('Required End Date')).toHaveValue('');
  expect(screen.getByLabelText('Notification Date')).toHaveValue(currentDateTimeDefaults().date);
  expect(screen.queryByDisplayValue('OLD123')).not.toBeInTheDocument();
  expect(screen.queryByDisplayValue('OLDLOCATION')).not.toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: /Breakdown Indicator/ })).not.toBeChecked();
  tab('Items');
  for (const name of ['Object & Damage Parts', 'Causes', 'Tasks', 'Activities']) {
    tab(name);
    expect(screen.getByText(name === 'Object & Damage Parts' ? 'No items added.' : 'No rows added.')).toBeInTheDocument();
  }
  expect(screen.getByRole('button', { name: 'Add Activity' })).toBeEnabled();
  tab('General Information');
};
beforeAll(async () => { await import('@/pages/CreateNotification'); });
beforeEach(() => {
  vi.clearAllMocks(); localStorage.clear();
  vi.mocked(callNotificationDisplay).mockResolvedValue(reply);
});

describe('Actual app Notification route lifecycle', () => {
  it.each(['/notifications/456', '/notifications/456/display'])('opens a fresh Create after %s with populated header and rows', async path => {
    window.history.replaceState({}, '', path); render(<App />);
    await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Old notification'));
    if (!path.endsWith('/display')) fireEvent.change(screen.getByPlaceholderText('Describe the issue'), { target: { value: 'Unsaved change' } });
    fireEvent.click(screen.getByRole('link', { name: 'New notification' }));
    await fresh();
    fireEvent.change(screen.getByPlaceholderText('Describe the issue'), { target: { value: 'Fresh draft' } });
    tab('Items'); tab('General Information');
    expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Fresh draft');
    fireEvent.click(screen.getByRole('link', { name: 'Change record' }));
    await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Old notification'));
  });

  it('does not let a delayed Change response repopulate Create', async () => {
    let resolve!: (value: typeof reply) => void;
    vi.mocked(callNotificationDisplay).mockReturnValue(new Promise(done => { resolve = done; }));
    window.history.replaceState({}, '', '/notifications/456'); render(<App />);
    await waitFor(() => expect(callNotificationDisplay).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('link', { name: 'New notification' }));
    await fresh();
    fireEvent.change(screen.getByPlaceholderText('Describe the issue'), { target: { value: 'Fresh draft' } });
    await act(async () => resolve(reply));
    expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Fresh draft');
    expect(screen.queryByDisplayValue('OLD123')).not.toBeInTheDocument();
  });

  it('retains QR prefill when Create is opened from Change', async () => {
    window.history.replaceState({}, '', '/notifications/456'); render(<App />);
    await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Old notification'));
    fireEvent.click(screen.getByRole('link', { name: 'QR notification' }));
    await screen.findByRole('heading', { name: 'Create Notification' });
    expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('');
    expect(screen.getByDisplayValue('QR123')).toBeInTheDocument();
    expect(screen.getByDisplayValue('QRLOCATION')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('OLD123')).not.toBeInTheDocument();
  });
});