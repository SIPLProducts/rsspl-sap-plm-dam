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
  it.each(['/notifications/456', '/notifications/456/display'])('shows returned and blank Object Part descriptions read-only on %s without write support', async path => {
    vi.mocked(callNotificationDisplay).mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: '456', QMTXT: 'Live text', ITEMS: [{ QLFDPOS: '1', OTEIL: 'C', ITEM_CODE_TEXT: 'Live description', FETXT: 'Independent' }, { QLFDPOS: '2', OTEIL: 'D' }] }]) });
    open(path);
    await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live text'));
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    expect(await screen.findByLabelText('Object Part Description 1')).toHaveValue('Live description');
    expect(screen.getByLabelText('Object Part Description 1')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Object Part Description 2')).toHaveValue('');
    if (path.endsWith('/display')) {
      await waitFor(() => expect(screen.getByLabelText('Object Part Description 1')).toBeDisabled());
      expect(screen.queryByRole('button', { name: /^Save$/ })).not.toBeInTheDocument();
    }
  });
  it('allows Change description editing and clearing only with an explicitly supported item key', async () => {
    vi.mocked(loadSapConfigs).mockReturnValue([{ id: 'change', name: 'Change Notification', status: 'Active', method: 'PUT', fields: [], endpointPath: '/dam/notification/notification', bodyTemplate: JSON.stringify({ CHANGE: { ITEMS: [{ OTGRP: '', OTEIL: '', ITEM_CODE_TEXT: '' }] } }) }] as ReturnType<typeof loadSapConfigs>);
    vi.mocked(callNotificationDisplay).mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: '456', QMTXT: 'Live text', ITEMS: [{ QLFDPOS: '1', OTEIL: 'C', ITEM_CODE_TEXT: 'Live description', FETXT: 'Independent' }] }]) });
    open('/notifications/456');
    await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live text'));
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    const input = await screen.findByLabelText('Object Part Description 1');
    expect(input).not.toHaveAttribute('readonly');
    fireEvent.change(input, { target: { value: 'Edited description' } });
    expect(input).toHaveValue('Edited description');
    fireEvent.change(input, { target: { value: '' } });
    expect(input).toHaveValue('');
    expect(screen.getByPlaceholderText('Description')).toHaveValue('Independent');
  });
  it('Create allows an independent Object Part Description without changing Item Text', async () => {
    open('/notifications/create');
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    fireEvent.click(screen.getByRole('button', { name: /^Add Item$/ }));
    const description = await screen.findByLabelText('Object Part Description 1');
    expect(description).toHaveValue('');
    fireEvent.change(description, { target: { value: 'Manual object description' } });
    expect(description).toHaveValue('Manual object description');
    expect(screen.getByPlaceholderText('Description')).toHaveValue('');
    fireEvent.change(description, { target: { value: '' } });
    expect(description).toHaveValue('');
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Damage Parts$/ }), { button: 0, ctrlKey: false });
    expect(screen.queryByLabelText('Object Part Description 1')).not.toBeInTheDocument();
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
