import { describe, it, expect } from 'vitest';
import { buildDeleteUserPayload, parseCreateUserReply } from './userManagementService';
describe('Delete User', () => {
  it('builds DELETE payload', () => expect(buildDeleteUserPayload('123')).toEqual({ DELETE: { USER: '123' } }));
  it('TRUE is success', () => expect(parseCreateUserReply('{"STATUS":"TRUE","MESSAGE":"User 123 deleted successfully"}')).toMatchObject({ ok: true, message: 'User 123 deleted successfully' }));
  it('FALSE is failure', () => expect(parseCreateUserReply('{"STATUS":"FALSE","MESSAGE":"x"}').ok).toBe(false));
});
