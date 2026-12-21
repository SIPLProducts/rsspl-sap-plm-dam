import { afterEach, describe, expect, it, vi } from 'vitest';
import { createUuid } from '@/lib/uuid';
import { makeRole } from '@/lib/userManagementRoles';

const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const values = { name: 'HOD', code: '', description: 'Head of department' };
afterEach(() => vi.unstubAllGlobals());

describe('HTTP-compatible identifiers', () => {
  it('uses native randomUUID when available', () => {
    const randomUUID = vi.fn(() => '12345678-1234-4123-8123-123456789abc');
    vi.stubGlobal('crypto', { randomUUID });
    expect(createUuid()).toBe('12345678-1234-4123-8123-123456789abc');
    expect(randomUUID).toHaveBeenCalledOnce();
  });

  it('generates a version 4 UUID using HTTP-available getRandomValues', () => {
    const getRandomValues = vi.fn((bytes: Uint8Array) => bytes.fill(255));
    vi.stubGlobal('crypto', { getRandomValues });
    expect(createUuid()).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
    expect(getRandomValues).toHaveBeenCalledOnce();
  });

  it('creates distinct roles without randomUUID and keeps existing IDs and permissions', () => {
    const getRandomValues = globalThis.crypto.getRandomValues.bind(globalThis.crypto);
    vi.stubGlobal('crypto', { getRandomValues });
    const first = makeRole(values);
    const second = makeRole(values);
    expect(first.id).toMatch(uuidV4);
    expect(second.id).toMatch(uuidV4);
    expect(second.id).not.toBe(first.id);
    first.permissions = { '/dashboard': ['view'] };
    const edited = makeRole({ ...values, name: 'Updated HOD' }, first);
    expect(edited.id).toBe(first.id);
    expect(edited.code).toBe('HOD');
    expect(edited.permissions).toEqual({ '/dashboard': ['view'] });
  });
});