import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CreateNotification from '@/pages/CreateNotification';
import { TooltipProvider } from '@/components/ui/tooltip';
import { fetchSapConfigs, loadSapConfigs } from '@/lib/sapConfig';
import { callCreateNotification } from '@/lib/sapNotificationCreate';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn(), info: vi.fn(), warning: vi.fn() } }));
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
vi.mock('@/lib/sapNotificationTechnicalObjectFetch', () => ({ fetchNotificationTechnicalObject: vi.fn().mockResolvedValue(null) }));
vi.mock('@/lib/sapNotificationCreate', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/sapNotificationCreate')>();
  const body = JSON.stringify({ STATUS: 'TRUE', MESSAGE: 'Notification 110000000470 created successfully.', NOTIFICATION_NUMBER: '110000000470' });
  return { ...actual, callCreateNotification: vi.fn(async (_config: unknown, payload: unknown) => ({
    status: 200, headers: {}, body, business: actual.getSapCreateNotificationBusinessResult(body), payload,
  })) };
});

const createConfig = {
  id: 'create', name: 'Create Notification', status: 'Active', method: 'POST', endpointPath: '/dam/notification/notification',
  bodyRootKey: '',
  bodyTemplate: JSON.stringify({ ACTION: 'CREATE', QMART: 'R1', QMTXT: 'Template sample text', EFFECT: '2', ENDMLFNDATE: '', LONG_TEXT: 'Template sample long text' }),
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
  fireEvent.mouseDown(screen.getByRole('tab', { name: /^Malfunction data$/ }), { button: 0, ctrlKey: false });
}

async function savedPayload() {
  fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
  await waitFor(() => expect(callCreateNotification).toHaveBeenCalled());
  return vi.mocked(callCreateNotification).mock.calls[0][1] as Record<string, unknown>;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(loadSapConfigs).mockReturnValue([createConfig] as ReturnType<typeof loadSapConfigs>);
  vi.mocked(fetchSapConfigs).mockResolvedValue([]);
});

describe('Notification Effect field', () => {
  it('shows the Effect box beside the End of Malfunction Date box', () => {
    openCreate();
    openMalfunctionData();
    const cell = (element: HTMLElement) => element.closest('div.space-y-1.5')?.parentElement;
    const effect = screen.getByLabelText('Effect');
    const endDate = screen.getByLabelText('End of Malfunction Date');
    expect(effect).toBeInTheDocument();
    expect(cell(effect)?.previousElementSibling).toBe(cell(endDate));
  });

  it('sends the value entered in the Effect box', async () => {
    openCreate();
    fireEvent.change(screen.getByPlaceholderText('Enter notification type'), { target: { value: 'R1' } });
    fireEvent.change(screen.getByPlaceholderText('Describe the issue'), { target: { value: 'Pump test' } });
    openMalfunctionData();
    fireEvent.change(screen.getByLabelText('Effect'), { target: { value: '3' } });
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
});
