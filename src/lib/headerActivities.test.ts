import { describe, it, expect } from 'vitest';
import { activeActivities } from './headerContext';
import { sapScreenAccess } from './roles';

const acts = [
  { werks: '3703', role: 'USER', activities: ['WORK_ORDERS'] },
  { werks: '3210', role: 'USER', activities: ['NOTIFICATIONS'] },
  { werks: '3210', role: 'PLANNER', activities: [] },
];
describe('header role-scoped screens', () => {
  it('ADMIN role allows every screen', () => {
    expect(activeActivities(acts, { plants: ['3703'], role: 'ADMIN' }, {})).toEqual(['*']);
  });
  it('uses only the selected role on selected plants', () => {
    const a = activeActivities(acts, { plants: ['3703'], role: 'USER' }, {});
    expect(a).toEqual(['WORK_ORDERS']);
    expect(sapScreenAccess('/notifications', { roles: [], activities: a })).toBe(false);
    expect(sapScreenAccess('/work-orders', { roles: [], activities: a })).toBe(true);
  });
  it('merges same role across plants', () => {
    expect(activeActivities(acts, { plants: ['3703', '3210'], role: 'USER' }, {}).sort()).toEqual(['NOTIFICATIONS', 'WORK_ORDERS']);
  });
  it('falls back to saved role screens when SAP sends none', () => {
    expect(activeActivities(acts, { plants: ['3210'], role: 'PLANNER' }, { PLANNER: ['DASHBOARD', 'REPORTS'] })).toEqual(['DASHBOARD', 'REPORTS']);
  });
  it('uses saved role permissions when SAP activities conflict', () => {
    const saved = { USER: ['DASHBOARD', 'USER_MANAGEMENT'] };
    const selected = activeActivities(acts, { plants: ['3703'], role: 'USER' }, saved);
    expect(selected).toEqual(['DASHBOARD', 'USER_MANAGEMENT']);
    expect(sapScreenAccess('/user-management', { roles: [], activities: selected })).toBe(true);
    expect(sapScreenAccess('/work-orders', { roles: [], activities: selected })).toBe(false);
  });
  it('does not restore SAP screens removed from a saved role', () => {
    expect(activeActivities(acts, { plants: ['3703'], role: 'USER' }, { USER: [] })).toEqual([]);
  });
});
