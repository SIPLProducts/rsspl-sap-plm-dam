import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest';
import {
  buildCreateNotificationPayload, shapeCreateNotificationPayload, callCreateNotification,
  redactNotificationCreateResponse, getSapCreateNotificationBusinessResult, CREATE_NOTIFICATION_STRUCTURE,
} from '@/lib/sapNotificationCreate';

// An older saved API Settings template that does not list every structure key.
const oldTemplate = { ACTION: 'CREATE', QMART: '', QMTXT: '', EQUNR: '', AUSVN: '', AUZTV: '', PRIOK: '', ITEMS: [{ QLFDPOS: '', FETXT: '' }] };
const config = {
  id: 'c1', name: 'Create Notification', method: 'POST', status: 'Active', bodyTemplate: JSON.stringify(oldTemplate), bodyRootKey: '',
  baseUrl: 'http://sap', endpointPath: '/dam/notification/notification', username: 'u', password: 'p', timeout: '30000',
} as never;
const screen = { ACTION: 'CREATE', QMART: 'R1', QMTXT: 'test', AUSVN: '2026-11-06', AUZTV: '16:36:54', STRMN: '2026-11-06', REVISION: 'PM2026' };

const screenSave = () => shapeCreateNotificationPayload({ ...screen, ...buildCreateNotificationPayload(config, screen) }, oldTemplate);

beforeEach(() => localStorage.setItem('sap_session', JSON.stringify({ user: 'CREATE_TEST_USER' })));
afterEach(() => { vi.restoreAllMocks(); localStorage.removeItem('sap_session'); });

describe('Create Notification sends the required structure', () => {
  it('fills structure keys an older saved template does not list', () => {
    const out = screenSave() as Record<string, unknown>;
    expect(out.STRMLFNTIME).toBe('163654');
    expect(out.STRMN).toBe('20261106');
    expect(out.REVISION).toBe('PM2026');
    expect(out).not.toHaveProperty('AUZTV');
  });

  it('sends the shaped payload unchanged instead of re-overlaying the saved template', async () => {
    let sent: any;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_u, init) => {
      sent = JSON.parse(String((init as RequestInit).body)).body;
      return new Response(JSON.stringify({ status: 200, headers: {}, body: '' }), { status: 200 });
    });
    const shaped = screenSave();
    await callCreateNotification(config, shaped, { prebuilt: true });
    expect(Object.keys(sent)).toEqual([...CREATE_NOTIFICATION_STRUCTURE.header, 'ITEMS', 'CAUSE', 'TASK', 'ACTIVITY']);
    expect(sent.STRMLFNTIME).toBe('163654');
  });
});

describe('Saved template samples never reach SAP', () => {
  it('sends blank shown boxes and the screen malfunction start time, not template samples', () => {
    const sampleTemplate = { ACTION: 'CREATE', QMART: '', QMTXT: '', AUSVN: '20261016', STRMLFNTIME: '104020', ENDMLFNDATE: '20261016', ENDMLFNTIME: '120000', LONG_TEXT: 'update' };
    const cfg = { bodyTemplate: JSON.stringify(sampleTemplate), bodyRootKey: '' } as never;
    // What Save builds: shown boxes left empty are sent as '', the combined start control owns STRMLFNTIME.
    const screenPayload = { ENDMLFNDATE: '', ENDMLFNTIME: '', LONG_TEXT: '', ACTION: 'CREATE', QMART: 'R1', QMTXT: 'test', AUSVN: '2026-11-06', AUZTV: '16:36:54', STRMLFNTIME: '16:36:54' };
    const out = shapeCreateNotificationPayload({ ...screenPayload, ...buildCreateNotificationPayload(cfg, screenPayload) }, sampleTemplate) as Record<string, unknown>;
    expect(out).toMatchObject({ AUSVN: '20261106', STRMLFNTIME: '163654', ENDMLFNDATE: '', ENDMLFNTIME: '', LONG_TEXT: '' });
  });
});

describe('Create Notification reply handling', () => {
  it('never confirms an empty 200 reply', () => {
    expect(getSapCreateNotificationBusinessResult('')).toMatchObject({ success: false, unconfirmed: true });
    expect(redactNotificationCreateResponse('')).toMatch(/EMPTY reply/);
  });
  it('shows a non-JSON reply as redacted text', () => {
    const view = redactNotificationCreateResponse('<html><body><h1>500 Internal Error</h1> password=abc</body></html>');
    expect(view).toMatch(/HTML reply/);
    expect(view).toContain('500 Internal Error');
    expect(view).not.toContain('abc');
  });
});
