import { describe, it, expect } from 'vitest';
import { buildCreateUserPayload, type UmRole } from '@/lib/userManagement';
import { parseCreateUserReply } from '@/lib/userManagementService';

const roles = [{ id: 'r1', name: 'ADMIN' }, { id: 'r2', name: 'USER' }] as unknown as UmRole[];
describe('Create User SAP API', () => {
  it('maps form to create payload', () => {
    const p = buildCreateUserPayload({ userId: '123', firstName: 'Test', lastName: 'User', email: 'abcd@gmail.com', phone: '',
      plantRoles: [{ plant: '3210', roleId: 'r1' }, { plant: '3703', roleId: 'r2' }], password: 'Test@1234', confirmPassword: 'Test@1234' }, roles);
    expect(p).toEqual({ create: { user: '123', first_name: 'Test', last_name: 'User', plants: [{ werks: '3210' }, { werks: '3703' }],
      roles: [{ werks: '3210', role: 'ADMIN' }, { werks: '3703', role: 'USER' }], email: 'abcd@gmail.com', contact: '',
      password: 'Test@1234', zconfpswd: 'Test@1234', status: 'ACTIVE' } });
  });
  it('success only on STATUS TRUE', () => {
    expect(parseCreateUserReply('{"STATUS":"TRUE","MESSAGE":"User 123 created successfully","NUMBER":"200"}')).toMatchObject({ ok: true, message: 'User 123 created successfully' });
    expect(parseCreateUserReply('{"STATUS":"FALSE","MESSAGE":"User exists"}')).toMatchObject({ ok: false, message: 'User exists' });
  });
});
