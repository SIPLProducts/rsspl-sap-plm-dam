import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CreateNotification from '@/pages/CreateNotification';
import { getNotificationConfig, callNotificationDisplay } from '@/lib/sapNotifications';
import { fetchSapConfigs, loadSapConfigs } from '@/lib/sapConfig';
import { TooltipProvider } from '@/components/ui/tooltip';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('@/lib/sapConfig', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/sapConfig')>();
  return { ...actual, fetchSapConfigs: vi.fn().mockResolvedValue([]), loadSapConfigs: vi.fn().mockReturnValue([]), findActiveConfig: () => undefined };
});
vi.mock('@/lib/sapNotifications', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/sapNotifications')>(), getNotificationConfig: vi.fn(), callNotificationDisplay: vi.fn(),
}));
vi.mock('@/lib/sapFunctionalLocationF4', () => ({ fetchFunctionalLocationF4Options: vi.fn().mockResolvedValue([]) }));
vi.mock('@/lib/sapNotificationCauseF4', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/sapNotificationCauseF4')>(), fetchNotificationCauseF4: vi.fn().mockResolvedValue({ groups: [] }),
}));
const selected = (id: string, description: string) => ({ NotificationNumber: id, SapResponse: { QMNUM: id, QMTXT: description, QMART: '', EQUNR: '000123', TASK: [], CAUSE: [], ACTIVITY: [], ITEMS: [] } });
const response = (description: string, id = '456') => ({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: id, QMTXT: description, QMART: '', TASK: [], CAUSE: [], ACTIVITY: [], ITEMS: [] }]) });
function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}
function SwitchRecord() {
  const navigate = useNavigate();
  return <button onClick={() => navigate('/notifications/789', { state: { notification: selected('789', 'Second record') } })}>Switch record</button>;
}
function open(state?: unknown) {
  return render(<TooltipProvider><MemoryRouter initialEntries={[{ pathname: '/notifications/456', state }]}><SwitchRecord /><Routes><Route path="/notifications/:notificationNumber" element={<CreateNotification />} /></Routes></MemoryRouter></TooltipProvider>);
}
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(loadSapConfigs).mockReturnValue([]);
  vi.mocked(getNotificationConfig).mockResolvedValue({ id: 'get', method: 'GET' } as Awaited<ReturnType<typeof getNotificationConfig>>);
});

describe('Notification Edit background hydration', () => {
  it.each(['CAUSE', 'TASK', 'ACTIVITY'])('restores %s fields but blocks empty rows when Change has no array contract', async section => {
    const textKey = section === 'CAUSE' ? 'CAUSETEXT' : section === 'TASK' ? 'TASK_TEXT' : 'ACTTEXT';
    vi.mocked(loadSapConfigs).mockReturnValue([
      { id: 'change', name: 'Change Notification', status: 'Active', method: 'PUT', bodyTemplate: JSON.stringify({ CHANGE: { QMNUM: '', QMTXT: '' } }), fields: [{ sapParameter: `CHANGE.${section}[].${textKey}`, uiFieldName: 'Configured Text' }] },
      { id: 'create', name: 'Create Notification', status: 'Active', method: 'POST', bodyTemplate: JSON.stringify({ [section]: [{ [textKey]: '', EXTRA: '' }] }) },
    ] as ReturnType<typeof loadSapConfigs>);
    vi.mocked(callNotificationDisplay).mockResolvedValue(response('Fresh'));
    open();
    await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Fresh'));
    const name = section === 'CAUSE' ? 'Cause' : section === 'TASK' ? 'Task' : 'Activity';
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: section === 'CAUSE' ? /^Causes$/ : section === 'TASK' ? /^Tasks$/ : /^Activities$/ }), { button: 0, ctrlKey: false });
    expect(screen.getByRole('columnheader', { name: 'Configured Text' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: `Add ${name}` })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('Change Notification configuration');
  });
  it('adds editable Cause rows from a supported Change template and preserves them through late hydration', async () => {
    const pending = deferred<ReturnType<typeof response>>();
    vi.mocked(callNotificationDisplay).mockReturnValue(pending.promise);
    vi.mocked(loadSapConfigs).mockReturnValue([{ id: 'change', name: 'Change Notification', status: 'Active', method: 'PUT', bodyTemplate: JSON.stringify({ CHANGE: { CAUSE: [{ ITEM_SORT_NO: '', CAUSETEXT: '' }] } }) }] as ReturnType<typeof loadSapConfigs>);
    open({ notification: selected('456', 'Preview') });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Causes$/ }), { button: 0, ctrlKey: false });
    fireEvent.click(screen.getByRole('button', { name: 'Add Cause' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Cause' }));
    expect(screen.getByRole('textbox', { name: 'Cause Item Sort Number 2' })).toHaveValue('2');
    const inputs = within(screen.getByRole('table')).getAllByRole('textbox');
    fireEvent.change(inputs[1], { target: { value: 'New cause' } });
    fireEvent.click(screen.getByRole('button', { name: 'Remove cause 2' }));
    await act(async () => pending.resolve(response('Fresh')));
    expect(within(screen.getByRole('table')).getAllByRole('textbox')[1]).toHaveValue('New cause');
  });
  it.each([
    ['Tasks', 'TASK', 'TASK_SORT_NO', 'Task Sort Number', 'Task'],
    ['Activities', 'ACTIVITY', 'ITEM_SORT_NO', 'Item Sort Number', 'Activity'],
  ])('numbers %s by displayed order with a missing column and renumbers additions and removals', async (tab, section, sortKey, label, rowName) => {
    const pending = deferred<ReturnType<typeof response>>();
    vi.mocked(callNotificationDisplay).mockReturnValue(pending.promise);
    vi.mocked(loadSapConfigs).mockReturnValue([{ id: 'change', name: 'Change Notification', status: 'Active', method: 'PUT', bodyTemplate: JSON.stringify({ CHANGE: { [section]: [{ TEXT: '' }] } }) }] as ReturnType<typeof loadSapConfigs>);
    const source = [{ [sortKey]: '10' }, { [sortKey]: '2' }, { [sortKey]: '' }];
    const before = JSON.stringify(source);
    const preview = selected('456', 'Preview');
    open({ notification: { ...preview, SapResponse: { ...preview.SapResponse, [section]: source } } });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: new RegExp(`^${tab}$`) }), { button: 0, ctrlKey: false });
    const serials = () => screen.getAllByRole('textbox', { name: new RegExp(`^${rowName} ${label} `) });
    expect(serials().map(input => (input as HTMLInputElement).value)).toEqual(['1', '2', '3']);
    serials().forEach(input => expect(input).toHaveAttribute('readonly'));
    fireEvent.click(screen.getByRole('button', { name: `Remove ${section.toLowerCase()} 2` }));
    expect(serials().map(input => (input as HTMLInputElement).value)).toEqual(['1', '2']);
    fireEvent.click(screen.getByRole('button', { name: `Add ${rowName}` }));
    expect(serials().map(input => (input as HTMLInputElement).value)).toEqual(['1', '2', '3']);
    fireEvent.click(screen.getByRole('button', { name: `Remove ${section.toLowerCase()} 3` }));
    fireEvent.click(screen.getByRole('button', { name: `Remove ${section.toLowerCase()} 1` }));
    expect(serials()[0]).toHaveValue('1');
    expect(JSON.stringify(source)).toBe(before);
    await act(async () => pending.resolve(response('Fresh')));
    expect(serials()).toHaveLength(1);
  });
  it.each(['TASK', 'ACTIVITY'])('keeps configured %s sort column casing and row edits attached after deletion', async section => {
    const sortKey = section === 'TASK' ? 'task_sort_no' : 'item_sort_no';
    const label = section === 'TASK' ? 'Task Sort Number' : 'Item Sort Number';
    const tab = section === 'TASK' ? 'Tasks' : 'Activities';
    const rows = [{ [sortKey]: '20', TEXT: 'First' }, { [sortKey]: '10', TEXT: 'Second' }];
    vi.mocked(loadSapConfigs).mockReturnValue([{ id: 'change', name: 'Change Notification', status: 'Active', method: 'PUT', bodyTemplate: JSON.stringify({ CHANGE: { [section]: rows } }) }] as ReturnType<typeof loadSapConfigs>);
    vi.mocked(callNotificationDisplay).mockResolvedValue({ ...response('Fresh'), body: JSON.stringify([{ QMNUM: '456', QMTXT: 'Fresh', [section]: rows }]) });
    open();
    await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Fresh'));
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: new RegExp(`^${tab}$`) }), { button: 0, ctrlKey: false });
    expect(screen.getAllByRole('columnheader', { name: label })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: `Remove ${section.toLowerCase()} 1` }));
    const inputs = within(screen.getByRole('table')).getAllByRole('textbox');
    expect(inputs[0]).toHaveValue('1');
    expect(inputs[1]).toHaveValue('Second');
    fireEvent.change(inputs[1], { target: { value: 'Edited second' } });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^General Information$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: new RegExp(`^${tab}$`) }), { button: 0, ctrlKey: false });
    expect(within(screen.getByRole('table')).getAllByRole('textbox')[1]).toHaveValue('Edited second');
    expect(rows[1][sortKey]).toBe('10');
  });
  it('shares live Breakdown Indicator across tabs and protects a toggle from late hydration', async () => {
    const pending = deferred<ReturnType<typeof response>>();
    vi.mocked(callNotificationDisplay).mockReturnValue(pending.promise);
    const preview = selected('456', 'Short preview');
    open({ notification: { ...preview, SapResponse: { ...preview.SapResponse, MSAUS: 'X' } } });
    const checkbox = () => screen.getByRole('checkbox', { name: 'Breakdown Indicator (MSAUS)' });
    expect(checkbox()).toBeChecked();
    expect(checkbox()).toHaveAttribute('id', 'notification-breakdown');
    fireEvent.click(checkbox());
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Malfunction Data$/ }), { button: 0, ctrlKey: false });
    expect(checkbox()).not.toBeChecked();
    expect(checkbox()).toHaveAttribute('id', 'breakdown');
    fireEvent.click(checkbox());
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^General Information$/ }), { button: 0, ctrlKey: false });
    expect(checkbox()).toBeChecked();
    fireEvent.click(checkbox());
    await act(async () => pending.resolve({ ...response('Fresh SAP'), body: JSON.stringify([{ QMNUM: '456', QMTXT: 'Fresh SAP', MSAUS: 'X' }]) }));
    expect(checkbox()).not.toBeChecked();
    expect(screen.getByLabelText('Description (QMTXT) *')).toHaveValue('Short preview');
  });
  it('keeps short description and multiline Long Text independent through refresh and tabs', async () => {
    const pending = deferred<ReturnType<typeof response>>();
    vi.mocked(callNotificationDisplay).mockReturnValue(pending.promise);
    const preview = selected('456', 'Short preview');
    open({ notification: { ...preview, SapResponse: { ...preview.SapResponse, LONG_TEXT: 'Detailed preview' } } });
    expect(screen.getByLabelText('Description (QMTXT) *').tagName).toBe('INPUT');
    expect(screen.getByLabelText('Long Text').tagName).toBe('TEXTAREA');
    expect(screen.getByLabelText('Long Text')).toHaveValue('Detailed preview');
    fireEvent.change(screen.getByLabelText('Long Text'), { target: { value: 'Edited details\nSecond line' } });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Tasks$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^General Information$/ }), { button: 0, ctrlKey: false });
    await act(async () => pending.resolve(response('Fresh short description')));
    expect(screen.getByLabelText('Description (QMTXT) *')).toHaveValue('Short preview');
    expect(screen.getByLabelText('Long Text')).toHaveValue('Edited details\nSecond line');
    expect(screen.getAllByLabelText('Long Text')).toHaveLength(1);
  });
  it('previews matching SAP immediately and refreshes once without duplicate settings fetching', async () => {
    const pending = deferred<ReturnType<typeof response>>();
    vi.mocked(callNotificationDisplay).mockReturnValue(pending.promise);
    open({ notification: selected('456', 'Selected preview') });
    expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Selected preview');
    await waitFor(() => expect(callNotificationDisplay).toHaveBeenCalledTimes(1));
    expect(getNotificationConfig).toHaveBeenCalledTimes(1);
    expect(fetchSapConfigs).not.toHaveBeenCalled();
    await act(async () => pending.resolve(response('Fresh SAP')));
    expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Fresh SAP');
  });
  it('preserves header edits when a delayed read completes', async () => {
    const pending = deferred<ReturnType<typeof response>>();
    vi.mocked(callNotificationDisplay).mockReturnValue(pending.promise);
    open({ notification: selected('456', 'Selected preview') });
    fireEvent.change(screen.getByPlaceholderText('Describe the issue'), { target: { value: 'My edit' } });
    fireEvent.change(screen.getByPlaceholderText('Enter reporter name'), { target: { value: 'My reporter' } });
    await act(async () => pending.resolve(response('Fresh SAP')));
    expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('My edit');
    expect(screen.getByPlaceholderText('Enter reporter name')).toHaveValue('My reporter');
  });
  it('never applies an old response to a newly selected record', async () => {
    const first = deferred<ReturnType<typeof response>>();
    const second = deferred<ReturnType<typeof response>>();
    vi.mocked(callNotificationDisplay).mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    open({ notification: selected('456', 'First record') });
    await waitFor(() => expect(callNotificationDisplay).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByText('Switch record'));
    expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Second record');
    expect(screen.getByPlaceholderText('Enter reporter name')).toHaveValue('');
    await act(async () => first.resolve(response('Late first record')));
    expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Second record');
    await act(async () => second.resolve(response('Fresh second record', '789')));
    expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Fresh second record');
  });
  it.each([undefined, { notification: selected('999', 'Wrong preview') }])('direct or mismatched entry waits for the matching live row', async state => {
    const pending = deferred<ReturnType<typeof response>>();
    vi.mocked(callNotificationDisplay).mockReturnValue(pending.promise);
    open(state);
    expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('');
    await act(async () => pending.resolve(response('Fresh direct record')));
    expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Fresh direct record');
  });
  it('retains preview on failed refresh, cleans up loading, and blocks Save', async () => {
    vi.mocked(callNotificationDisplay).mockRejectedValue(new Error('Read timed out'));
    const { toast } = await import('sonner');
    open({ notification: selected('456', 'Selected preview') });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Notification could not be refreshed from SAP.', expect.anything()));
    expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Selected preview');
    fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
    expect(toast.error).toHaveBeenLastCalledWith('This notification could not be verified in SAP. Reopen it to refresh before saving.');
    expect(callNotificationDisplay).toHaveBeenCalledTimes(1);
  });
  it('titles the screen without repeating the notification number', async () => {
    vi.mocked(callNotificationDisplay).mockResolvedValue(response('Fresh'));
    open({ notification: selected('456', 'Selected preview') });
    await waitFor(() => expect(screen.getByLabelText('Description (QMTXT) *')).toHaveValue('Selected preview'));
    const title = screen.getByRole('heading', { level: 1 });
    expect(title).toHaveTextContent('Edit Notification');
    expect(title.textContent).not.toContain('456');
    expect(document.getElementById('notification-header-number')).toHaveValue('456');
  });
});