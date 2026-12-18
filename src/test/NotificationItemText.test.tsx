import { Children, isValidElement, type ReactElement } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CreateNotification from '@/pages/CreateNotification';
import { TooltipProvider } from '@/components/ui/tooltip';
import { callNotificationDisplay, getNotificationConfig } from '@/lib/sapNotifications';
import { fetchNotificationCauseF4, normalizeNotificationCauseF4Response } from '@/lib/sapNotificationCauseF4';
import fixture from './fixtures-notification-object-part-f4.json';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('@/lib/sapConfig', async original => ({
  ...await original<typeof import('@/lib/sapConfig')>(), fetchSapConfigs: vi.fn().mockResolvedValue([]), loadSapConfigs: vi.fn().mockReturnValue([]), findActiveConfig: () => undefined,
}));
vi.mock('@/lib/sapNotifications', async original => ({
  ...await original<typeof import('@/lib/sapNotifications')>(), getNotificationConfig: vi.fn(), callNotificationDisplay: vi.fn(),
}));
vi.mock('@/lib/sapFunctionalLocationF4', () => ({ fetchFunctionalLocationF4Options: vi.fn().mockResolvedValue([]) }));
vi.mock('@/lib/sapNotificationCauseF4', async original => ({
  ...await original<typeof import('@/lib/sapNotificationCauseF4')>(), fetchNotificationCauseF4: vi.fn(),
}));
// Keep page selection handlers real; use native selects to avoid portal/pointer emulation in this regression.
vi.mock('@/components/ui/select', () => ({
  Select: ({ children, value, onValueChange, disabled }: { children: ReactElement[]; value: string; onValueChange: (value: string) => void; disabled: boolean }) => {
    const nodes = Children.toArray(children).filter(isValidElement) as ReactElement<Record<string, unknown>>[];
    const trigger = nodes[0];
    const content = nodes[1];
    return <select aria-label={trigger?.props['aria-label'] as string} value={value} disabled={disabled} onChange={e => onValueChange(e.target.value)}><option value="" />{content?.props.children as ReactElement}</select>;
  },
  SelectTrigger: () => null, SelectContent: () => null, SelectValue: () => null,
  SelectItem: ({ value, children }: { value: string; children: ReactElement }) => <option value={value}>{children}</option>,
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getNotificationConfig).mockResolvedValue({ id: 'get', method: 'GET' } as Awaited<ReturnType<typeof getNotificationConfig>>);
  vi.mocked(callNotificationDisplay).mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify([{ QMNUM: '456', QMART: 'M1', QMTXT: 'Live text', ITEMS: [{ QLFDPOS: '1', FETXT: '' }] }]) });
  vi.mocked(fetchNotificationCauseF4).mockImplementation(async (_type, field) => field === 'OBJECT_PART'
    ? normalizeNotificationCauseF4Response(fixture, 'OBJECT_PART')
    : { groups: [], targetFields: { groupField: 'GROUP', codeField: 'CODE', codeTextField: 'TEXT' }, message: '' });
});

describe('Manual-only Notification Item Text', () => {
  it.each(['/notifications/create', '/notifications/456'])('keeps blank, manual and cleared Item Text independent of Object Part selections on %s', async path => {
    render(<TooltipProvider><MemoryRouter initialEntries={[path]}><Routes><Route path="/notifications/create" element={<CreateNotification />} /><Route path="/notifications/:notificationNumber" element={<CreateNotification />} /></Routes></MemoryRouter></TooltipProvider>);
    if (path.endsWith('/create')) fireEvent.change(screen.getByLabelText('Notification Type *'), { target: { value: 'M1' } });
    else await waitFor(() => expect(screen.getByPlaceholderText('Describe the issue')).toHaveValue('Live text'));
    await waitFor(() => expect(fetchNotificationCauseF4).toHaveBeenCalledWith('M1', 'OBJECT_PART'));
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Items$/ }), { button: 0, ctrlKey: false });
    if (path.endsWith('/create')) fireEvent.click(screen.getByRole('button', { name: /^Add Item$/ }));
    const tab = (name: string) => fireEvent.mouseDown(screen.getByRole('tab', { name: new RegExp(`^${name}$`) }), { button: 0, ctrlKey: false });
    expect(screen.queryByPlaceholderText('Description')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Object Part Description 1')).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Object Part group 1')).not.toBeDisabled());
    fireEvent.change(screen.getByLabelText('Object Part group 1'), { target: { value: 'COMPRESR' } });
    fireEvent.change(screen.getByLabelText('Object Part code 1'), { target: { value: '0004' } });
    tab('Damage Parts');
    expect(screen.getByPlaceholderText('Description')).toHaveValue('');
    const damageText = screen.getByLabelText('Damage code text 1');
    fireEvent.change(damageText, { target: { value: 'Separate damage description' } });
    for (const value of ['Free text / 123 & notes', 'Motor', '']) {
      fireEvent.change(screen.getByPlaceholderText('Description'), { target: { value } });
      tab('Object Parts');
      expect(screen.queryByPlaceholderText('Description')).not.toBeInTheDocument();
      fireEvent.change(screen.getByLabelText('Object Part group 1'), { target: { value: 'PM01' } });
      fireEvent.change(screen.getByLabelText('Object Part group 1'), { target: { value: 'COMPRESR' } });
      fireEvent.change(screen.getByLabelText('Object Part code 1'), { target: { value: '0005' } });
      tab('Damage Parts');
      expect(screen.getByPlaceholderText('Description')).toHaveValue(value);
      expect(screen.getByLabelText('Damage code text 1')).toHaveValue('Separate damage description');
    }
  });
});