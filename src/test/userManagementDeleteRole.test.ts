import { describe, it, expect } from 'vitest';
import { buildDeleteRolePayload, parseDeleteRoleReply } from '@/lib/userManagementService';
describe('Delete Role', () => {
  it('sends the role exactly as saved', () => expect(buildDeleteRolePayload('Scm Head')).toEqual({ DELETE: { ROLE: 'Scm Head' } }));
  it('SUCCESS means deleted', () => {
    const r = parseDeleteRoleReply('{"STATUS":"SUCCESS","MESSAGE":"Role Scm Head deleted successfully","NUMBER":"200"}');
    expect(r.ok).toBe(true); expect(r.message).toBe('Role Scm Head deleted successfully');
  });
  it('FALSE means not deleted', () => expect(parseDeleteRoleReply('{"STATUS":"FALSE","MESSAGE":"Role not found"}').ok).toBe(false));
});
