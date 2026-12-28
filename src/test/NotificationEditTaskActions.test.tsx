import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CreateNotification from '@/pages/CreateNotification';
import { TooltipProvider } from '@/components/ui/tooltip';
import { callNotificationDisplay, getNotificationConfig } from '@/lib/sapNotifications';
import { loadSapConfigs } from '@/lib/sapConfig';
import { callReleaseNotificationTask } from '@/lib/sapNotificationTaskRelease';
import { callCompleteNotificationTask } from '@/lib/sapNotificationTaskComplete';
import { showNotificationActionAlert } from '@/lib/notificationActionAlert';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() } }));
vi.mock('@/lib/sapConfig', async original => ({ ...await original<typeof import('@/lib/sapConfig')>(), fetchSapConfigs: vi.fn().mockResolvedValue([]), loadSapConfigs: vi.fn(), findActiveConfig: () => undefined }));
vi.mock('@/lib/sapNotifications', async original => ({ ...await original<typeof import('@/lib/sapNotifications')>(), getNotificationConfig: vi.fn(), callNotificationDisplay: vi.fn() }));
vi.mock('@/lib/sapFunctionalLocationF4', () => ({ fetchFunctionalLocationF4Options: vi.fn().mockResolvedValue([]) }));
vi.mock('@/lib/sapNotificationCauseF4', async original => ({ ...await original<typeof import('@/lib/sapNotificationCauseF4')>(), fetchNotificationCauseF4: vi.fn().mockResolvedValue({ groups: [] }) }));
vi.mock('@/lib/sapNotificationTaskRelease', async original => ({ ...await original<typeof import('@/lib/sapNotificationTaskRelease')>(), callReleaseNotificationTask: vi.fn(), getNotificationTaskReleaseConfigs: () => [{ id: 'release', name: 'Task Release' }], selectNotificationTaskReleaseConfig: () => ({ id: 'release' }) }));
vi.mock('@/lib/sapNotificationTaskComplete', async original => ({ ...await original<typeof import('@/lib/sapNotificationTaskComplete')>(), callCompleteNotificationTask: vi.fn(), selectNotificationTaskCompleteConfig: () => ({ id: 'complete' }) }));
vi.mock('@/lib/notificationActionAlert', () => ({ showNotificationActionAlert: vi.fn().mockResolvedValue(undefined) }));

const task = { TASK_SORT_NO: '0020', TASK_TEXT: 'Saved task', TASK_STATUS: 'OPEN' };
const result = { success: true, message: 'Dynamic task message', data: {}, httpStatus: 200 };
const response = (rows = [task], id = '456') => ({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: id, QMTXT: 'Live description', QMART: 'M2', TASK: rows }]) });
const clickTab = (name: string) => fireEvent.mouseDown(screen.getByRole('tab', { name: new RegExp(`^${name}$`) }), { button: 0, ctrlKey: false });
const tab = (name: string) => { if (name === 'Tasks' || name === 'Activities') clickTab('Items'); clickTab(name); };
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
  tab('Tasks');
}
async function submit(name: string) {
  fireEvent.click(screen.getByRole('button', { name }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name }));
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
});

describe('Edit task actions', () => {
  it.each(['Release Task', 'Complete Task'])('clears selection after reordered %s readback instead of targeting another saved pair', async name => {
    const first = { ITEM_SORT_NO: '0004', TASK_SORT_NO: '0007', TASK_TEXT: 'First task', TASK_STATUS: 'TSOS' };
    const second = { ITEM_SORT_NO: '0008', TASK_SORT_NO: '0001', TASK_TEXT: 'Second task', TASK_STATUS: 'TSOS' };
    vi.mocked(loadSapConfigs).mockReturnValue([{ id: 'change', name: 'Change Notification', method: 'PUT', status: 'Active', bodyTemplate: JSON.stringify({ CHANGE: { TASK: [first] } }) }] as ReturnType<typeof loadSapConfigs>);
    vi.mocked(callNotificationDisplay).mockResolvedValue(response([first, second]));
    await ready();
    fireEvent.click(screen.getByRole('radio', { name: 'Select task 0007' }));
    vi.mocked(callNotificationDisplay).mockResolvedValue(response([second, first]));
    await submit(name);
    const call = name === 'Release Task' ? callReleaseNotificationTask : callCompleteNotificationTask;
    expect(call).toHaveBeenCalledWith(expect.objectContaining({ id: name === 'Release Task' ? 'release' : 'complete' }), '456', '7', '4');
    expect(screen.getByRole('radio', { name: 'Select task 0007' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Select task 0001' })).not.toBeChecked();
    expect(screen.getByLabelText('Selected task actions')).not.toHaveTextContent('/ Task');
    expect(screen.getByRole('button', { name })).toBeDisabled();
  });
  it.each(['Release Task', 'Complete Task'])('runs %s with the real saved ID, refreshes tasks only and preserves other edits', async name => {
    await ready();
    expect(screen.getByRole('button', { name })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Mark Successful' })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Task Task Sort Number 1' })).toHaveValue('1');
    tab('General Information');
    fireEvent.change(screen.getByPlaceholderText('Describe the issue'), { target: { value: 'Unsaved description' } });
    tab('Tasks');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select task 0020' }));
    vi.mocked(callNotificationDisplay).mockResolvedValue(response([{ ...task, TASK_STATUS: 'COMPLETED' }]));
    await submit(name);
    const call = name === 'Release Task' ? callReleaseNotificationTask : callCompleteNotificationTask;
    expect(call).toHaveBeenCalledTimes(1);
    expect(call).toHaveBeenCalledWith(expect.objectContaining({ id: name === 'Release Task' ? 'release' : 'complete' }), '456', '0020');
    expect(showNotificationActionAlert).toHaveBeenCalledWith(expect.objectContaining({ message: result.message }), undefined);
    expect(within(screen.getByRole('table')).getAllByRole('textbox').some(input => (input as HTMLInputElement).value === 'COMPLETED')).toBe(true);
    tab('General Information');
    expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Unsaved description');
  });
  it('blocks unsaved additions and task edits, clears removed selections and never writes on cancellation', async () => {
    await ready();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select task 0020' }));
    fireEvent.click(screen.getByRole('button', { name: 'Release Task' }));
    fireEvent.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: /^Close$/ })[0]);
    expect(callReleaseNotificationTask).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Add Task' }));
    expect(screen.getByRole('checkbox', { name: 'Select task row 2' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Complete Task' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Remove task 2' }));
    expect(screen.getByRole('button', { name: 'Complete Task' })).toBeEnabled();
    fireEvent.change(within(screen.getByRole('table')).getAllByRole('textbox')[1], { target: { value: 'Edited task' } });
    expect(screen.getByRole('button', { name: 'Release Task' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Remove task 1' }));
    expect(screen.getByLabelText('Selected task actions')).not.toHaveTextContent('/ Task 0020');
    expect(callCompleteNotificationTask).not.toHaveBeenCalled();
  });
  it('retains confirmed success and reports refresh failure separately, preventing further task writes', async () => {
    await ready();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select task 0020' }));
    vi.mocked(callNotificationDisplay).mockRejectedValue(new Error('Read unavailable'));
    await submit('Complete Task');
    expect(showNotificationActionAlert).toHaveBeenCalledWith(expect.objectContaining({ success: true, message: result.message, refreshMessage: expect.stringContaining('Read unavailable') }), undefined);
    expect(screen.getByRole('checkbox', { name: 'Select task 0020' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Release Task' })).toBeDisabled();
  });
  it('requires fresh verification even when the passed record has tasks', async () => {
    vi.mocked(callNotificationDisplay).mockRejectedValue(new Error('Read failed'));
    open(false, { notification: { NotificationNumber: '456', SapResponse: { QMNUM: '456', TASK: [task] } } });
    tab('Tasks');
    expect(screen.getByRole('checkbox', { name: 'Select task 0020' })).toBeDisabled();
    await act(async () => {});
    expect(screen.getByRole('button', { name: 'Release Task' })).toBeDisabled();
  });
  it('blocks duplicate live identifiers and read-only roles', async () => {
    localStorage.setItem('demo_user_role', 'VIEWER');
    vi.mocked(callNotificationDisplay).mockResolvedValue(response([task, { ...task, TASK_SORT_NO: '20' }]));
    await ready();
    expect(screen.getByRole('checkbox', { name: 'Select task 0020' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Select task 20' })).toBeDisabled();
  });
  it('clears selection when switching notifications', async () => {
    await ready();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select task 0020' }));
    vi.mocked(callNotificationDisplay).mockResolvedValue(response([], '789'));
    fireEvent.click(screen.getByRole('button', { name: 'Switch record' }));
    await waitFor(() => expect(screen.getByLabelText('Selected task actions')).toHaveTextContent('789'));
    expect(screen.getByLabelText('Selected task actions')).not.toHaveTextContent('/ Task 0020');
    expect(screen.getByRole('button', { name: 'Release Task' })).toBeDisabled();
  });
  it('does not add task actions to Create', async () => {
    open(true);
    tab('Tasks');
    expect(screen.queryByRole('button', { name: 'Release Task' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Complete Task' })).not.toBeInTheDocument();
  });
});