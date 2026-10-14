import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CreateNotification from '@/pages/CreateNotification';
import { TooltipProvider } from '@/components/ui/tooltip';
import { callNotificationDisplay, getNotificationConfig } from '@/lib/sapNotifications';
import { loadSapConfigs } from '@/lib/sapConfig';
import { callReleaseNotificationTask } from '@/lib/sapNotificationTaskRelease';
import { callCompleteNotificationTask } from '@/lib/sapNotificationTaskComplete';
import { callPutNotificationInProcess } from '@/lib/sapNotificationPutInProcess';
import { callCompleteNotification } from '@/lib/sapNotificationComplete';
import { showNotificationActionAlert } from '@/lib/notificationActionAlert';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() } }));
vi.mock('@/lib/sapConfig', async original => ({ ...await original<typeof import('@/lib/sapConfig')>(), fetchSapConfigs: vi.fn().mockResolvedValue([]), loadSapConfigs: vi.fn(), findActiveConfig: () => undefined }));
vi.mock('@/lib/sapNotifications', async original => ({ ...await original<typeof import('@/lib/sapNotifications')>(), getNotificationConfig: vi.fn(), callNotificationDisplay: vi.fn() }));
vi.mock('@/lib/sapFunctionalLocationF4', () => ({ fetchFunctionalLocationF4Options: vi.fn().mockResolvedValue([]) }));
vi.mock('@/lib/sapNotificationCauseF4', async original => ({ ...await original<typeof import('@/lib/sapNotificationCauseF4')>(), fetchNotificationCauseF4: vi.fn().mockResolvedValue({ groups: [] }) }));
vi.mock('@/lib/sapNotificationTaskRelease', async original => ({ ...await original<typeof import('@/lib/sapNotificationTaskRelease')>(), callReleaseNotificationTask: vi.fn(), getNotificationTaskReleaseConfigs: () => [{ id: 'release', name: 'Task Release' }], selectNotificationTaskReleaseConfig: () => ({ id: 'release' }) }));
vi.mock('@/lib/sapNotificationTaskComplete', async original => ({ ...await original<typeof import('@/lib/sapNotificationTaskComplete')>(), callCompleteNotificationTask: vi.fn(), selectNotificationTaskCompleteConfig: () => ({ id: 'complete' }) }));
vi.mock('@/lib/notificationActionAlert', () => ({ showNotificationActionAlert: vi.fn().mockResolvedValue(undefined) }));

vi.mock('@/lib/sapNotificationPutInProcess', async original => ({ ...await original<typeof import('@/lib/sapNotificationPutInProcess')>(), callPutNotificationInProcess: vi.fn(), getNotificationPutInProcessConfigs: () => [{ id: 'notif-release', name: 'Notification Release' }], selectNotificationPutInProcessConfig: () => ({ id: 'notif-release' }) }));
vi.mock('@/lib/sapNotificationComplete', async original => ({ ...await original<typeof import('@/lib/sapNotificationComplete')>(), callCompleteNotification: vi.fn(), selectNotificationCompleteConfig: () => ({ id: 'notif-complete' }) }));

const task = { TASK_SORT_NO: '0020', TASK_TEXT: 'Saved task', TASK_STATUS: 'OPEN' };
const result = { success: true, message: 'Dynamic task message', data: {}, httpStatus: 200 };
const response = (rows = [task], id = '456') => ({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: id, QMTXT: 'Live description', QMART: 'M2', STTXT: 'OSNO', TASK: rows }]) });
const tab = (name: string) => fireEvent.mouseDown(screen.getByRole('tab', { name: new RegExp(`^${name}$`) }), { button: 0, ctrlKey: false });
function Switch() {
  const navigate = useNavigate();
  return <button onClick={() => navigate('/notifications/789')}>Switch record</button>;
}
function open(create = false, state?: unknown) {
  render(<TooltipProvider><MemoryRouter initialEntries={[{ pathname: create ? '/create' : '/notifications/456', state }]}><Switch /><Routes><Route path="/create" element={<CreateNotification />} /><Route path="/notifications/:notificationNumber" element={<CreateNotification />} /></Routes></MemoryRouter></TooltipProvider>);
}
async function ready() {
  open();
  await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live description'));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Complete', exact: true })).toBeEnabled());
}
async function submit(name: string) {
  fireEvent.click(screen.getByRole('button', { name }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: name === 'Release' ? 'Release Notification' : name }));
  await waitFor(() => expect(showNotificationActionAlert).toHaveBeenCalled());
}
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  vi.mocked(getNotificationConfig).mockResolvedValue({ id: 'get', method: 'GET' } as Awaited<ReturnType<typeof getNotificationConfig>>);
  vi.mocked(loadSapConfigs).mockReturnValue([{ id: 'change', name: 'Change Notification', method: 'PUT', status: 'Active', bodyTemplate: JSON.stringify({ CHANGE: { TASK: [task] } }) }] as ReturnType<typeof loadSapConfigs>);
  vi.mocked(callNotificationDisplay).mockResolvedValue(response());
  vi.mocked(callReleaseNotificationTask).mockResolvedValue(result);
  vi.mocked(callCompleteNotificationTask).mockResolvedValue(result);
  vi.mocked(callPutNotificationInProcess).mockResolvedValue(result);
  vi.mocked(callCompleteNotification).mockResolvedValue(result);
});

describe('Edit notification status actions', () => {
  it.each(['Release', 'Complete'])('runs %s once for the verified notification and reads back SAP status', async name => {
    await ready();
    expect(screen.getByLabelText('Selected notification actions')).not.toHaveTextContent('Selected Notification');
    vi.mocked(callNotificationDisplay).mockResolvedValue({ ...response(), body: JSON.stringify([{ QMNUM: '456', QMART: 'M2', QMTXT: 'Live description', STTXT: 'NOCO', TASK: [task] }]) });
    await submit(name);
    const call = name === 'Release' ? callPutNotificationInProcess : callCompleteNotification;
    expect(call).toHaveBeenCalledTimes(1);
    if (name === 'Release') expect(call).toHaveBeenCalledWith(expect.objectContaining({ id: 'notif-release' }), '456');
    else expect(call).toHaveBeenCalledWith(expect.objectContaining({ id: 'notif-complete' }), '456');
    expect(callReleaseNotificationTask).not.toHaveBeenCalled();
    expect(callCompleteNotificationTask).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue('NOCO')).toBeInTheDocument();
    expect(showNotificationActionAlert).toHaveBeenCalledWith(expect.objectContaining({ message: result.message }), undefined);
  });
  it('blocks actions for unsaved edits and does not write after cancellation', async () => {
    await ready();
    fireEvent.click(screen.getByRole('button', { name: 'Release', exact: true }));
    fireEvent.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: /^Close$/ })[0]);
    expect(callPutNotificationInProcess).not.toHaveBeenCalled();
    fireEvent.change(screen.getByPlaceholderText('Describe the issue'), { target: { value: 'Unsaved description' } });
    expect(screen.getByRole('button', { name: 'Release', exact: true })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Complete', exact: true })).toBeDisabled();
  });
  it('preserves confirmed success on failed refresh and blocks further writes', async () => {
    await ready();
    vi.mocked(callNotificationDisplay).mockRejectedValue(new Error('Read unavailable'));
    await submit('Complete');
    expect(showNotificationActionAlert).toHaveBeenCalledWith(expect.objectContaining({ success: true, refreshMessage: expect.stringContaining('Read unavailable') }), undefined);
    expect(screen.getByRole('button', { name: 'Release', exact: true })).toBeDisabled();
  });
  it('never refreshes or fabricates success after SAP rejection', async () => {
    await ready();
    vi.mocked(callCompleteNotification).mockResolvedValue({ ...result, success: false, message: 'SAP denied completion' });
    await submit('Complete');
    expect(callNotificationDisplay).toHaveBeenCalledTimes(1);
    expect(screen.getByDisplayValue('OSNO')).toBeInTheDocument();
    expect(showNotificationActionAlert).toHaveBeenCalledWith(expect.objectContaining({ success: false, message: 'SAP denied completion' }), undefined);
  });
  it('blocks unverified notifications and read-only access', async () => {
    localStorage.setItem('demo_user_role', 'VIEWER');
    open();
    await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live description'));
    expect(screen.getByRole('button', { name: 'Release', exact: true })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Complete', exact: true })).toBeDisabled();
  });
  it('serializes Save and task actions and preserves edits entered during processing', async () => {
    await ready();
    let finish: ((value: typeof result) => void) | undefined;
    vi.mocked(callCompleteNotification).mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete', exact: true }));
    const confirm = within(screen.getByRole('dialog')).getByRole('button', { name: 'Complete', exact: true });
    fireEvent.click(confirm); fireEvent.click(confirm);
    expect(callCompleteNotification).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Save', exact: true, hidden: true })).toBeDisabled();
    fireEvent.change(screen.getByPlaceholderText('Describe the issue'), { target: { value: 'Entered during action' } });
    await act(async () => { finish?.(result); });
    await waitFor(() => expect(showNotificationActionAlert).toHaveBeenCalled());
    expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Entered during action');
    expect(screen.getByRole('button', { name: 'Complete', exact: true })).toBeDisabled();
  });
  it('does not overwrite a newly selected record with an older action readback', async () => {
    await ready();
    let finish: ((value: typeof result) => void) | undefined;
    vi.mocked(callCompleteNotification).mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete', exact: true }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Complete', exact: true }));
    vi.mocked(callNotificationDisplay).mockResolvedValue(response([], '789'));
    fireEvent.click(screen.getByRole('button', { name: 'Switch record', hidden: true }));
    await waitFor(() => expect(screen.getByDisplayValue('789')).toBeInTheDocument());
    await act(async () => { finish?.(result); });
    await waitFor(() => expect(showNotificationActionAlert).toHaveBeenCalled());
    expect(screen.getByDisplayValue('789')).toBeInTheDocument();
    expect(callNotificationDisplay).toHaveBeenCalledTimes(2);
  });
});
