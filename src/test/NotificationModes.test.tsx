import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CreateNotification from '@/pages/CreateNotification';
import NotificationNumberEntry from '@/pages/NotificationNumberEntry';
import { getNotificationConfig, callNotificationDisplay } from '@/lib/sapNotifications';
import { loadSapConfigs } from '@/lib/sapConfig';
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

const Where = () => <output aria-label="path">{useLocation().pathname}</output>;
const open = (path: string) => render(<TooltipProvider><MemoryRouter initialEntries={[path]}><Where /><Routes>
  <Route path="/notifications/create" element={<CreateNotification />} />
  <Route path="/notifications/edit" element={<NotificationNumberEntry mode="edit" />} />
  <Route path="/notifications/:notificationNumber" element={<CreateNotification />} />
  <Route path="/notifications/:notificationNumber/display" element={<CreateNotification />} />
</Routes></MemoryRouter></TooltipProvider>);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(loadSapConfigs).mockReturnValue([]);
  vi.mocked(getNotificationConfig).mockResolvedValue({ id: 'get', method: 'GET' } as Awaited<ReturnType<typeof getNotificationConfig>>);
  vi.mocked(callNotificationDisplay).mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: '456', QMTXT: 'Live text', TASK: [], CAUSE: [], ACTIVITY: [], ITEMS: [] }]) });
});

describe('Notification Create / Edit / Display modes', () => {
  it('automatically numbers added Create Activity rows and retains Act Sort No 1', async () => {
    vi.mocked(loadSapConfigs).mockReturnValue([
      { id: 'create', name: 'Create Notification', status: 'Active', method: 'POST', fields: [], endpointPath: '/dam/notification/notification', bodyTemplate: JSON.stringify({ ACTIVITY: [{ ITEM_SORT_NO: '', ACT_SORT_NO: '', ACTTEXT: '' }] }) },
    ] as ReturnType<typeof loadSapConfigs>);
    open('/notifications/create');
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Activities$/ }), { button: 0, ctrlKey: false });
    const verify = (count: number) => {
      expect(screen.getAllByLabelText(/^Activity Item Sort Number \d+$/)).toHaveLength(count);
      for (let i = 1; i <= count; i++) {
        expect(screen.getByLabelText(`Activity Item Sort Number ${i}`)).toHaveValue(String(i));
        expect(screen.getByLabelText(`Activity Item Sort Number ${i}`)).toHaveAttribute('readonly');
        expect(screen.getByLabelText(`Act Sort No ${i}`)).toHaveValue('1');
      }
    };
    for (let i = 1; i <= 3; i++) {
      fireEvent.click(screen.getByRole('button', { name: /^Add Activity$/ }));
      verify(i);
    }
    fireEvent.click(screen.getByRole('button', { name: /^Remove activity 2$/ }));
    verify(2);
    fireEvent.click(screen.getByRole('button', { name: /^Add Activity$/ }));
    verify(3);
  });
  it.each(['/notifications/create', '/notifications/456', '/notifications/456/display'])('numbers Task Item Sort Number by displayed row order on %s', async path => {
    const taskRows = ['', '0009', '0003', '0020'].map((item, index) => ({ ITEM_SORT_NO: item, TASK_SORT_NO: String(index + 7).padStart(4, '0'), TASK_TEXT: `Task text ${index + 1}` }));
    const rowTemplate = { ITEM_SORT_NO: '', TASK_SORT_NO: '', TASK_TEXT: '' };
    vi.mocked(loadSapConfigs).mockReturnValue([
      { id: 'create', name: 'Create Notification', status: 'Active', method: 'POST', fields: [], endpointPath: '/dam/notification/notification', bodyTemplate: JSON.stringify({ TASK: [rowTemplate] }) },
      { id: 'change', name: 'Change Notification', status: 'Active', method: 'PUT', fields: [], endpointPath: '/dam/notification/notification', bodyTemplate: JSON.stringify({ CHANGE: { TASK: [rowTemplate] } }) },
    ] as ReturnType<typeof loadSapConfigs>);
    vi.mocked(callNotificationDisplay).mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: '456', QMTXT: 'Live text', TASK: taskRows }]) });
    open(path);
    if (!path.endsWith('/create')) await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live text'));
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Tasks$/ }), { button: 0, ctrlKey: false });
    if (path.endsWith('/create')) for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: /^Add Task$/ }));
    const verifySequence = (count: number) => {
      expect(screen.getAllByLabelText(/^Task Item Sort Number \d+$/)).toHaveLength(count);
      for (let i = 1; i <= count; i++) {
        expect(screen.getByLabelText(`Task Item Sort Number ${i}`)).toHaveValue(String(i));
        expect(screen.getByLabelText(`Task Item Sort Number ${i}`)).toHaveAttribute('readonly');
        expect(screen.getByLabelText(`Task Task Sort Number ${i}`)).toHaveValue('1');
      }
    };
    verifySequence(4);
    if (!path.endsWith('/display')) {
      fireEvent.click(screen.getByRole('button', { name: /^Remove task 2$/ }));
      verifySequence(3);
      if (!path.endsWith('/create')) expect(screen.getByDisplayValue('Task text 3')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /^Add Task$/ }));
      verifySequence(4);
    }
  });
  it.each(['/notifications/create', '/notifications/456', '/notifications/456/display'])('omits Object Part Description and preserves other item fields on %s', async path => {
    vi.mocked(loadSapConfigs).mockReturnValue([{ id: 'change', name: 'Change Notification', status: 'Active', method: 'PUT', fields: [], endpointPath: '/dam/notification/notification', bodyTemplate: JSON.stringify({ CHANGE: { ITEMS: [{ OTGRP: '', OTEIL: '', ITEM_CODE_TEXT: '' }] } }) }] as ReturnType<typeof loadSapConfigs>);
    vi.mocked(callNotificationDisplay).mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: '456', QMTXT: 'Live text', ITEMS: [{ QLFDPOS: '1', OTEIL: 'C', ITEM_CODE_TEXT: 'Live description', FETXT: 'Independent' }] }]) });
    open(path);
    if (!path.endsWith('/create')) await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live text'));
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    if (path.endsWith('/create')) fireEvent.click(screen.getByRole('button', { name: /^Add Item$/ }));
    expect(screen.queryByRole('columnheader', { name: 'Object Part Description' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Object Part Description 1')).not.toBeInTheDocument();
    for (const name of ['Item', 'Object Part Grp', 'Object Part Code']) expect(screen.getByRole('columnheader', { name: new RegExp(`^${name}$`) })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Object & Damage Parts' })).toHaveAttribute('data-state', 'active');
    for (const name of ['Damage Grp', 'Damage Code']) expect(screen.getByRole('columnheader', { name })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Damage Code Text' })).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /^Item Text$/ })).toBeInTheDocument();
    const text = screen.getByPlaceholderText('Description');
    expect(text).toHaveValue(path.endsWith('/create') ? '' : 'Independent');
    if (path.endsWith('/display')) {
      await waitFor(() => expect(text).toBeDisabled());
      expect(screen.queryByRole('button', { name: /^Save$/ })).not.toBeInTheDocument();
    } else {
      fireEvent.change(text, { target: { value: 'Manual item text' } });
      expect(text).toHaveValue('Manual item text');
    }
  });
  it.each(['/notifications/create', '/notifications/456', '/notifications/456/display'])('removes Cause Code Text while retaining Cause Text and row controls on %s', async path => {
    const cause = { ITEM_SORT_NO: '1', CAUSE_SORT_NO: '0007', CAUSE_CODEGRP: 'G', CAUSE_CODE: 'C', cause_code_text: 'Internal SAP text', CAUSETEXT: 'Manual cause', CUSTOM_DESCRIPTION: 'Mapped internal text' };
    const bodyTemplate = JSON.stringify({ CAUSE: [Object.fromEntries(Object.keys(cause).map(key => [key, '']))] });
    const fields = [{ id: 'text', sapParameter: 'CAUSE[].CUSTOM_DESCRIPTION', uiFieldName: 'Cause Code Text' }];
    vi.mocked(loadSapConfigs).mockReturnValue([{ id: 'create', name: 'Create Notification', status: 'Active', method: 'POST', fields, endpointPath: '/dam/notification/notification', bodyTemplate }] as ReturnType<typeof loadSapConfigs>);
    vi.mocked(getNotificationConfig).mockResolvedValue({ id: 'get', method: 'GET', bodyTemplate, fields } as Awaited<ReturnType<typeof getNotificationConfig>>);
    vi.mocked(callNotificationDisplay).mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: '456', QMTXT: 'Live text', CAUSE: [cause] }]) });
    open(path);
    if (!path.endsWith('/create')) await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live text'));
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Causes$/ }), { button: 0, ctrlKey: false });
    if (path.endsWith('/create')) fireEvent.click(screen.getByRole('button', { name: /^Add Cause$/ }));
    expect(screen.queryByRole('columnheader', { name: /cause.?code.?text/i })).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue('Internal SAP text')).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue('Mapped internal text')).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Cause Text' })).toBeInTheDocument();
    expect(screen.getByLabelText('Cause Sort No 1')).toHaveValue('1');
    if (path.endsWith('/display')) await waitFor(() => expect(screen.getByDisplayValue('Manual cause')).toBeDisabled());
    else {
      fireEvent.click(screen.getByRole('button', { name: /^Remove cause 1$/ }));
      expect(screen.getByText('No rows added.')).toBeInTheDocument();
      expect(screen.getByText('No rows added.')).toHaveAttribute('colspan', '6');
    }
  });
  it.each(['TASK', 'ACTIVITY'] as const)('removes only %s code text in all modes, preserving manual text and rows', async section => {
    // Each mode has its own render so loaded state and read-only restrictions are exercised.
    for (const path of ['/notifications/create', '/notifications/456', '/notifications/456/display']) {
      const activity = section === 'ACTIVITY';
      const prefix = activity ? 'ACT' : 'TASK';
      const textKey = activity ? 'ACTTEXT' : 'TASK_TEXT';
      const row = { ITEM_SORT_NO: '1', [activity ? 'ACT_SORT_NO' : 'TASK_SORT_NO']: '0007', [`${prefix}_CODEGRP`]: 'G', [`${prefix}_CODE`]: 'C', [`${prefix.toLowerCase()}_code_text`]: 'Internal SAP text', [textKey]: 'Manual text', CUSTOM_DESCRIPTION: 'Mapped internal text' };
      const bodyTemplate = JSON.stringify({ [section]: [Object.fromEntries(Object.keys(row).map(key => [key, '']))] });
      const fields = [{ id: 'text', sapParameter: `${section}[].CUSTOM_DESCRIPTION`, uiFieldName: `${activity ? 'Activity' : 'Task'} Code Text` }];
      vi.mocked(loadSapConfigs).mockReturnValue([{ id: 'create', name: 'Create Notification', status: 'Active', method: 'POST', fields, endpointPath: '/dam/notification/notification', bodyTemplate }] as ReturnType<typeof loadSapConfigs>);
      vi.mocked(getNotificationConfig).mockResolvedValue({ id: 'get', method: 'GET', bodyTemplate, fields } as Awaited<ReturnType<typeof getNotificationConfig>>);
      vi.mocked(callNotificationDisplay).mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: '456', QMTXT: 'Live text', [section]: [row] }]) });
      const view = open(path);
      if (!path.endsWith('/create')) await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live text'));
      fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
      fireEvent.mouseDown(screen.getByRole('tab', { name: activity ? /^Activities$/ : /^Tasks$/ }), { button: 0, ctrlKey: false });
      if (path.endsWith('/create')) fireEvent.click(screen.getByRole('button', { name: activity ? /^Add Activity$/ : /^Add Task$/ }));
      expect(screen.queryByRole('columnheader', { name: /code.?text/i })).not.toBeInTheDocument();
      expect(screen.queryByDisplayValue('Internal SAP text')).not.toBeInTheDocument();
      expect(screen.queryByDisplayValue('Mapped internal text')).not.toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: activity ? 'Activity Text' : 'Task Text' })).toBeInTheDocument();
      if (path.endsWith('/display')) await waitFor(() => expect(screen.getByDisplayValue('Manual text')).toBeDisabled());
      else {
        fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Remove ${section.toLowerCase()} 1$`) }));
        expect(screen.getByText('No rows added.')).toHaveAttribute('colspan', String(6 + (section === 'TASK' && !path.endsWith('/create') ? 1 : 0)));
      }
      view.unmount();
    }
  });
  it.each(['/notifications/create', '/notifications/456', '/notifications/456/display'])('shows display-only read-only Cause Sort No 1 on every row on %s', async path => {
    const bodyTemplate = JSON.stringify({ CAUSE: [{ ITEM_SORT_NO: '', CAUSE_SORT_NO: '', CAUSE_CODEGRP: '', CAUSE_CODE: '' }] });
    vi.mocked(loadSapConfigs).mockReturnValue([{ id: 'create', name: 'Create Notification', status: 'Active', method: 'POST', fields: [], endpointPath: '/dam/notification/notification', bodyTemplate }] as ReturnType<typeof loadSapConfigs>);
    vi.mocked(getNotificationConfig).mockResolvedValue({ id: 'get', method: 'GET', bodyTemplate, fields: [] } as Awaited<ReturnType<typeof getNotificationConfig>>);
    vi.mocked(callNotificationDisplay).mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: '456', QMTXT: 'Live text', CAUSE: [{ ITEM_SORT_NO: '2', CAUSE_SORT_NO: '0007' }, { ITEM_SORT_NO: '1', CAUSE_SORT_NO: '' }] }]) });
    open(path);
    if (!path.endsWith('/create')) await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live text'));
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Causes$/ }), { button: 0, ctrlKey: false });
    if (path.endsWith('/create')) {
      fireEvent.click(screen.getByRole('button', { name: /^Add Cause$/ }));
      fireEvent.click(screen.getByRole('button', { name: /^Add Cause$/ }));
    }
    for (const number of [1, 2]) {
      expect(screen.getByLabelText(`Cause Sort No ${number}`)).toHaveValue('1');
      expect(screen.getByLabelText(`Cause Sort No ${number}`)).toHaveAttribute('readonly');
      expect(screen.getByLabelText(`Cause Item Sort Number ${number}`)).toHaveValue(String(number));
    }
    if (!path.endsWith('/display')) {
      fireEvent.click(screen.getByRole('button', { name: /^Remove cause 1$/ }));
      expect(screen.getByLabelText('Cause Sort No 1')).toHaveValue('1');
      expect(screen.getByLabelText('Cause Item Sort Number 1')).toHaveValue('1');
      expect(screen.queryByLabelText('Cause Sort No 2')).not.toBeInTheDocument();
    }
  });
  it.each(['/notifications/create', '/notifications/456', '/notifications/456/display'])('shows display-only read-only Task Sort No 1 on every row on %s', async path => {
    const bodyTemplate = JSON.stringify({ TASK: [{ ITEM_SORT_NO: '', TASK_SORT_NO: '', TASK_TEXT: '' }] });
    vi.mocked(loadSapConfigs).mockReturnValue([{ id: 'create', name: 'Create Notification', status: 'Active', method: 'POST', fields: [], endpointPath: '/dam/notification/notification', bodyTemplate }] as ReturnType<typeof loadSapConfigs>);
    vi.mocked(getNotificationConfig).mockResolvedValue({ id: 'get', method: 'GET', bodyTemplate, fields: [] } as Awaited<ReturnType<typeof getNotificationConfig>>);
    vi.mocked(callNotificationDisplay).mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: '456', QMTXT: 'Live text', TASK: [{ ITEM_SORT_NO: '2', TASK_SORT_NO: '0007', TASK_TEXT: 'First task' }, { ITEM_SORT_NO: '1', TASK_SORT_NO: '', TASK_TEXT: 'Second task' }] }]) });
    open(path);
    if (!path.endsWith('/create')) await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live text'));
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Tasks$/ }), { button: 0, ctrlKey: false });
    if (path.endsWith('/create')) {
      fireEvent.click(screen.getByRole('button', { name: /^Add Task$/ }));
      fireEvent.click(screen.getByRole('button', { name: /^Add Task$/ }));
    }
    for (const number of [1, 2]) {
      expect(screen.getByLabelText(`Task Task Sort Number ${number}`)).toHaveValue('1');
      expect(screen.getByLabelText(`Task Task Sort Number ${number}`)).toHaveAttribute('readonly');
    }
    if (!path.endsWith('/display')) {
      fireEvent.click(screen.getByRole('button', { name: /^Remove task 1$/ }));
      expect(screen.getByLabelText('Task Task Sort Number 1')).toHaveValue('1');
      expect(screen.queryByLabelText('Task Task Sort Number 2')).not.toBeInTheDocument();
    }
  });
  it.each(['/notifications/create', '/notifications/456', '/notifications/456/display'])('shows display-only read-only Act Sort No 1 on every row on %s', async path => {
    const bodyTemplate = JSON.stringify({ ACTIVITY: [{ ITEM_SORT_NO: '', ACT_SORT_NO: '', ACT_CODEGRP: '', ACT_CODE: '' }] });
    vi.mocked(loadSapConfigs).mockReturnValue([{ id: 'create', name: 'Create Notification', status: 'Active', method: 'POST', fields: [], endpointPath: '/dam/notification/notification', bodyTemplate }] as ReturnType<typeof loadSapConfigs>);
    vi.mocked(getNotificationConfig).mockResolvedValue({ id: 'get', method: 'GET', bodyTemplate, fields: [] } as Awaited<ReturnType<typeof getNotificationConfig>>);
    vi.mocked(callNotificationDisplay).mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: '456', QMTXT: 'Live text', ACTIVITY: [{ ITEM_SORT_NO: '2', ACT_SORT_NO: '0007' }, { ITEM_SORT_NO: '1', ACT_SORT_NO: '' }] }]) });
    open(path);
    if (!path.endsWith('/create')) await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live text'));
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Activities$/ }), { button: 0, ctrlKey: false });
    if (path.endsWith('/create')) {
      fireEvent.click(screen.getByRole('button', { name: /^Add Activity$/ }));
      fireEvent.click(screen.getByRole('button', { name: /^Add Activity$/ }));
    }
    for (const number of [1, 2]) {
      expect(screen.getByLabelText(`Act Sort No ${number}`)).toHaveValue('1');
      expect(screen.getByLabelText(`Act Sort No ${number}`)).toHaveAttribute('readonly');
      expect(screen.getByLabelText(`Activity Item Sort Number ${number}`)).toHaveAttribute('readonly');
      expect(screen.getByLabelText(`Activity Item Sort Number ${number}`)).toHaveValue(String(path.endsWith('/create') ? number : 3 - number));
    }
    if (!path.endsWith('/display')) {
      fireEvent.click(screen.getByRole('button', { name: /^Remove activity 1$/ }));
      expect(screen.getByLabelText('Act Sort No 1')).toHaveValue('1');
      expect(screen.queryByLabelText('Act Sort No 2')).not.toBeInTheDocument();
    }
  });
  it.each(['/notifications/create', '/notifications/456', '/notifications/456/display'])('uses friendly planning labels without technical keys on %s', async path => {
    open(path);
    if (!path.endsWith('/create')) await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live text'));
    expect(screen.getByText('Planner Group / Planning Plant', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('Work Centre / Plant', { exact: true })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Planner Group')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Work Centre')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Planning Plant', { exact: true })).toBeInTheDocument();
      expect(screen.getByText('Plant', { exact: true })).toBeInTheDocument();
    });
    for (const key of ['INGRP', 'IWERK', 'GEWRK', 'SWERK']) {
      expect(screen.queryByText(key, { exact: true })).not.toBeInTheDocument();
      expect(screen.queryByPlaceholderText(key)).not.toBeInTheDocument();
    }
  });
  it('Create starts with a blank Required End Date and allows selection and clearing', async () => {
    open('/notifications/create');
    const endDate = screen.getByLabelText('Required End Date');
    await waitFor(() => expect(endDate).toHaveValue(''));
    expect(endDate).not.toBeDisabled();
    fireEvent.change(endDate, { target: { value: '2026-12-23' } });
    expect(endDate).toHaveValue('2026-12-23');
    fireEvent.change(endDate, { target: { value: '' } });
    await waitFor(() => expect(endDate).toHaveValue(''));
  });
  it('Display loads live data with locked fields and no Save', async () => {
    open('/notifications/456/display');
    await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live text'));
    await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toBeDisabled());
    expect(screen.queryByRole('button', { name: /^Save$/ })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Display Notification' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Change/ }));
    expect(screen.getByLabelText('path')).toHaveTextContent('/notifications/456');
  });
  it('mode tabs route between Display, Edit and Create', async () => {
    open('/notifications/456');
    fireEvent.click(screen.getByRole('button', { name: 'Display' }));
    expect(screen.getByLabelText('path')).toHaveTextContent('/notifications/456/display');
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(screen.getByLabelText('path')).toHaveTextContent('/notifications/create');
  });
  it('Edit without a number asks for one', () => {
    open('/notifications/edit');
    fireEvent.change(screen.getByLabelText('Notification number'), { target: { value: '789' } });
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByLabelText('path')).toHaveTextContent('/notifications/789');
  });
});
