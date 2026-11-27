import { describe, it, expect } from 'vitest';
import { rolesForPlants, pruneSelection } from './headerContext';
const pairs = [{ werks: '3210', role: 'ADMIN' }, { werks: '3703', role: 'USER' }, { werks: '3703', role: 'ADMIN' }];
describe('header plant/role', () => {
  it('lists roles only for selected plants', () => {
    expect(rolesForPlants(pairs, ['3703'])).toEqual(['USER', 'ADMIN']);
    expect(rolesForPlants(pairs, ['3210'])).toEqual(['ADMIN']);
  });
  it('drops a role when its plant is unticked', () => {
    expect(pruneSelection({ plants: ['3210'], role: 'USER' }, pairs, ['3210', '3703'])).toEqual({ plants: ['3210'], role: 'ADMIN' });
  });
});
