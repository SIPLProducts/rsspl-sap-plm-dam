/** Turns any save failure (Error or database error object) into readable text. */
export const saveErrorMessage = (e: unknown): string => {
  const err = e as { code?: string; message?: string } | null;
  if (err && (err.code === '42501' || /row-level security|permission denied/i.test(err.message ?? ''))) {
    return 'You need to be signed in with admin access to change SAP settings.';
  }
  if (err && typeof err.message === 'string' && err.message) return err.message;
  return 'Unknown error';
};
