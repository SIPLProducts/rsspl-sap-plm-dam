import { describe, it, expect } from 'vitest';
import { normalizeFunctionalLocationF4Options } from '@/lib/sapFunctionalLocationF4';

describe('Reported By F4', () => {
  it('reads user name code, name text and department', () => {
    const body = JSON.stringify({ reportedBy: [
      { code: '10000002', text: 'Test  DB ', department: '' },
      { code: '21000001', text: 'Alla Ayodhya Rami Reddy', department: 'MECH' },
    ] });
    expect(normalizeFunctionalLocationF4Options(body, 'reportedBy')).toEqual([
      { value: '10000002', text: 'Test DB' },
      { value: '21000001', text: 'Alla Ayodhya Rami Reddy', department: 'MECH' },
    ]);
  });
});
