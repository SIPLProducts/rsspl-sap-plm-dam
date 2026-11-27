import { describe, expect, it } from 'vitest';
import { buildCreateRolePayload, isCreateRoleConfig, parseCreateRoleReply } from '@/lib/userManagementService';

describe('Create Role SAP contract', () => {
  it('sends role, description and one ACTIVITY per screen without RELEASE_CODE', () => {
    const p = buildCreateRolePayload('admin', ' Administrator ', ['/dashboard', '/notifications/create', '/dashboard']);
    expect(p).toEqual({ CREATE: { ROLE: 'admin', ROLE_DES: 'Administrator', ACTIVITY: [{ ACTIVITY: 'DASHBOARD' }, { ACTIVITY: 'NOTIFICATIONS_CREATE' }] } });
    expect(JSON.stringify(p)).not.toContain('RELEASE_CODE');
  });
  it('succeeds only on STATUS SUCCESS or TRUE', () => {
    expect(parseCreateRoleReply('{"STATUS":"SUCCESS","MESSAGE":"Data created successfully","NUMBER":"200"}')).toMatchObject({ ok: true, message: 'Data created successfully' });
    expect(parseCreateRoleReply('{"STATUS":"FALSE","MESSAGE":"Role exists"}')).toMatchObject({ ok: false, message: 'Role exists' });
    expect(parseCreateRoleReply('<html>')).toMatchObject({ ok: false });
  });
  it('is identified as an active PUT to /pr/login/login', () => {
    const base = { status: 'Active', method: 'PUT', endpointPath: '/pr/login/login?sap-client=300' } as never;
    expect(isCreateRoleConfig(base)).toBe(true);
    expect(isCreateRoleConfig({ ...(base as object), method: 'POST' } as never)).toBe(false);
  });
});

import { buildEditRolePayload } from '@/lib/userManagementService';
describe('Edit Role SAP contract', () => {
  it('wraps the role in EDIT without RELEASE_CODE', () => {
    const p = buildEditRolePayload('ADMIN', 'Administrator', ['/dashboard']);
    expect(p).toEqual({ EDIT: { ROLE: 'ADMIN', ROLE_DES: 'Administrator', ACTIVITY: [{ ACTIVITY: 'DASHBOARD' }] } });
    expect(JSON.stringify(p)).not.toContain('RELEASE_CODE');
  });
  it('treats Data updated successfully as success', () => {
    expect(parseCreateRoleReply('{"STATUS":"SUCCESS","MESSAGE":"Data updated successfully","NUMBER":"200"}')).toMatchObject({ ok: true, message: 'Data updated successfully' });
  });
});

import { buildEditRolePayload as _edit, buildCreateRolePayload as _create } from '@/lib/userManagementService';
import { makeRole as _make } from '@/lib/userManagementRoles';
describe('role name sent exactly as typed', () => {
  it('create keeps "Scm Head"', () => {
    const r = _make({ name: ' Scm Head ', code: '', description: 'Scm Head' });
    expect(_create(r.code!, r.description, []).CREATE.ROLE).toBe('Scm Head');
  });
  it('edit keeps "Scm Head"', () => {
    expect((_edit('Scm Head', 'd', []) as any).EDIT.ROLE).toBe('Scm Head');
  });
});
