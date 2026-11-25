/** Service layer for User Management SAP calls. Replace bodies once SAP APIs are configured. */
import type { CreateUserPayload } from './userManagement';

export interface ServiceResult { ok: boolean; connected: boolean; message: string }

export async function createUser(_payload: CreateUserPayload): Promise<ServiceResult> {
  return { ok: false, connected: false, message: 'SAP login API not configured yet – user saved on this screen as Inactive.' };
}
