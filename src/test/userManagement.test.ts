import { describe, it, expect } from 'vitest';
import { emptyUserForm, validateUserForm, passwordProblems, type UmUser } from '@/lib/userManagement';

const valid = () => ({ ...emptyUserForm(), userId: 'TECH01', username: 'tech', name: 'A', email: 'a@x.com', roleIds: ['r'], plants: ['3750'], password: 'Abcdef1!', confirmPassword: 'Abcdef1!' });
const existing: UmUser = { id: '1', userId: 'TECH01', username: 'x', sapUserId: 'SAP1', name: 'x', email: 'a@x.com', phone: '', roleIds: [], plants: [], department: '', designation: '', status: 'Active', createdAt: '' };

describe('validateUserForm', () => {
  it('accepts a complete create form', () => expect(validateUserForm(valid(), 'create', [])).toEqual({}));
  it('rejects duplicate user ID case-insensitively', () => expect(validateUserForm({ ...valid(), userId: 'tech01' }, 'create', [existing]).userId).toBe('User ID already exists'));
  it('rejects duplicate email and SAP user ID', () => {
    const e = validateUserForm({ ...valid(), userId: 'NEW1', sapUserId: 'sap1' }, 'create', [existing]);
    expect(e.email).toBe('Email already exists'); expect(e.sapUserId).toBe('SAP User ID already exists');
  });
  it('ignores the user being edited for duplicates', () => expect(validateUserForm({ ...valid(), password: '', confirmPassword: '' }, 'edit', [existing], '1')).toEqual({}));
  it('requires password on create only', () => {
    expect(validateUserForm({ ...valid(), password: '', confirmPassword: '' }, 'create', []).password).toBe('Password is required');
  });
  it('flags mismatched confirm password', () => expect(validateUserForm({ ...valid(), confirmPassword: 'x' }, 'create', []).confirmPassword).toBe('Passwords do not match'));
  it('requires a role and a plant', () => {
    const e = validateUserForm({ ...valid(), roleIds: [], plants: [] }, 'create', []);
    expect(e.roleIds).toBeTruthy(); expect(e.plants).toBeTruthy();
  });
});
describe('passwordProblems', () => {
  it('lists weak password problems', () => expect(passwordProblems('abc')).toContain('at least 8 characters'));
  it('accepts a strong password', () => expect(passwordProblems('Abcdef1!')).toEqual([]));
});
