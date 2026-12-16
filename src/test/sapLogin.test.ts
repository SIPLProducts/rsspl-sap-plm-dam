import { describe, expect, it } from 'vitest';
import { buildLoginPayload, parseLoginReply, pickLoginConfig } from '@/lib/sapLogin';
import { sapScreenAccess } from '@/lib/roles';

const reply = { USER: 'TESTUSER', FIRST_NAME: 'Test', LAST_NAME: 'User', EMAIL: 'abc@gmail.com', STATUS: 'ACTIVE', CONTACT: '',
  PLANTS: [{ PLANT: '3703', ROLES: [{ ROLE: 'USER', ACTIVITIES: [] }], PR_KEYS: [] }] };

describe('SAP login', () => {
  it('prefers the dedicated DAM login over legacy PR regardless of order', () => {
    const pr = { id: 'pr', name: 'Login API', status: 'Active', method: 'POST', endpointPath: '/pr/login/login', bodyTemplate: '{"LOGIN":{}}' };
    const dam = { ...pr, id: 'dam', endpointPath: '/dam/login/login?sap-client=300' };
    expect(pickLoginConfig([pr, dam] as never)?.id).toBe('dam');
    expect(pickLoginConfig([dam, pr] as never)?.id).toBe('dam');
    expect(pickLoginConfig([pr, { ...dam, bodyTemplate: '' }] as never)?.id).toBe('dam');
    expect(pickLoginConfig([pr] as never)?.id).toBe('pr');
    expect(pickLoginConfig([{ ...dam, status: 'Inactive' }] as never)).toBeUndefined();
    expect(pickLoginConfig([{ ...dam, method: 'GET' }] as never)).toBeUndefined();
    expect(pickLoginConfig([{ ...dam, endpointPath: '/dam/login/login-extra' }] as never)).toBeUndefined();
  });

  it('sends LOGIN with capitalised trimmed user', () =>
    expect(buildLoginPayload(' testuser ', 'Test@1234')).toEqual({ LOGIN: { USER: 'TESTUSER', PASSWORD: 'Test@1234' } }));
  it('accepts an active user and reads plants and roles', () => {
    const r = parseLoginReply(JSON.stringify(reply));
    expect(r.ok).toBe(true);
    expect(r.session).toMatchObject({ user: 'TESTUSER', plants: ['3703'], roles: ['USER'], activities: [] });
  });
  it('rejects inactive users and replies without a user', () => {
    expect(parseLoginReply(JSON.stringify({ ...reply, STATUS: 'INACTIVE' })).ok).toBe(false);
    expect(parseLoginReply('{"STATUS":"FALSE","MESSAGE":"Invalid password"}')).toMatchObject({ ok: false, message: 'Invalid password' });
  });
  it('picks only the Login config, not Create User', () => {
    const create = { id: '1', name: 'Create User', status: 'Active', method: 'POST', endpointPath: '/pr/login/login', bodyTemplate: '{"create":{}}' };
    const login = { id: '2', name: 'Login API', status: 'Active', method: 'POST', endpointPath: '/pr/login/login?sap-client=300', bodyTemplate: '{"LOGIN":{"USER":""}}' };
    expect(pickLoginConfig([create, login] as never)?.id).toBe('2');
    expect(pickLoginConfig([create, { ...login, bodyTemplate: '' }] as never)?.id).toBe('2');
  });
});

describe('SAP screen access', () => {
  it('ADMIN opens everything', () => expect(sapScreenAccess('/user-management', { roles: ['ADMIN'], activities: [] })).toBe(true));
  it('others only open their activity screens plus dashboard', () => {
    const u = { roles: ['USER'], activities: ['NOTIFICATIONS_CREATE'] };
    expect(sapScreenAccess('/dashboard', u)).toBe(true);
    expect(sapScreenAccess('/notifications/create', u)).toBe(true);
    expect(sapScreenAccess('/notifications', u)).toBe(true);
    expect(sapScreenAccess('/work-orders', u)).toBe(false);
    expect(sapScreenAccess('/user-management', { roles: ['USER'], activities: [] })).toBe(false);
  });
});
