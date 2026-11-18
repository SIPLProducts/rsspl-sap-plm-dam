import { describe, it, expect } from 'vitest';
import { matchesApiSearch } from '@/lib/apiSearch';

const cfg = { name: 'Change Work Order', endpointPath: '/dam/workorder/order', method: 'PUT' };

describe('matchesApiSearch', () => {
  it('finds by name only', () => expect(matchesApiSearch(cfg, 'change')).toBe(true));
  it('ignores word order and case', () => expect(matchesApiSearch(cfg, 'WORK  change')).toBe(true));
  it('requires every word', () => expect(matchesApiSearch(cfg, 'change equipment')).toBe(false));
  it('empty query shows all', () => expect(matchesApiSearch(cfg, '   ')).toBe(true));
});
