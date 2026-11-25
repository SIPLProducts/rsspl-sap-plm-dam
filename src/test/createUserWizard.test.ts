import { describe, it, expect } from 'vitest';
import { emptyWizard, validateStep1, validateStep2, validateStep3, buildCreateUserPayload, displayNameOf, type UmUser } from '@/lib/userManagement';

const base = () => ({ ...emptyWizard(), userId: '1002', firstName: 'kvvk', lastName: 'prasad', email: 'a@b.com', phone: '8519954889', plantRoles: [{ plant: '3006', roleId: 'r1' }], password: 'abcdefghij', confirmPassword: 'abcdefghij' });

describe('Create User wizard', () => {
  it('requires contact email', () => expect(validateStep1({ ...base(), email: '' }, []).email).toBeTruthy());
  it('rejects duplicate user id', () => expect(validateStep1(base(), [{ userId: '1002', email: 'x@y.z' } as UmUser]).userId).toBe('User ID already exists'));
  it('needs plant and role on every row', () => {
    const e = validateStep2({ ...base(), plantRoles: [{ plant: '', roleId: '' }] });
    expect(e.plant0).toBeTruthy(); expect(e.role0).toBeTruthy();
  });
  it('password must be exactly 10 characters', () => {
    expect(validateStep3({ ...base(), password: 'abc', confirmPassword: 'abc' }).password).toBeTruthy();
    expect(validateStep3(base())).toEqual({});
  });
  it('builds payload with role names and display name', () => {
    const p = buildCreateUserPayload(base(), [{ id: 'r1', name: 'admin', description: '', permissions: {} }]);
    expect(p.DISPLAY_NAME).toBe('kvvk prasad'); expect(p.PLANT_ROLES).toEqual([{ PLANT: '3006', ROLE: 'admin' }]);
    expect(displayNameOf({ firstName: 'a', lastName: '' })).toBe('a');
  });
});
