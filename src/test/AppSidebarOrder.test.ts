import { beforeEach, describe, expect, it } from 'vitest';
import { navSections } from '@/components/layout/AppSidebar';
import { getRoleScreenGroups, getRoleScreenList } from '@/components/user-management/roleScreenList';
import { hasAccess } from '@/lib/roles';

const notificationUrls = ['/notifications', '/notifications/create', '/notifications/edit', '/notifications/display'];
const workOrderUrls = ['/work-orders', '/work-orders/create', '/work-orders/edit', '/work-orders/display'];

const operations = () => {
  const section = navSections.find(item => item.label === 'Operations');
  if (!section) throw new Error('Operations navigation section is missing');
  return section;
};

describe('Operations sidebar order', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('places Notifications before Work Orders without changing their child screens', () => {
    const items = operations().items;
    expect(items.slice(0, 2).map(item => item.title)).toEqual(['Notifications', 'Work Orders']);
    expect(items[0].children?.map(child => child.url)).toEqual(notificationUrls);
    expect(items[1].children?.map(child => child.url)).toEqual(workOrderUrls);
  });

  it('keeps the same role access to both modules', () => {
    expect(hasAccess('/notifications', 'PLANNER')).toBe(true);
    expect(hasAccess('/work-orders', 'PLANNER')).toBe(true);
    expect(hasAccess('/notifications', 'PRODUCTION_USER')).toBe(true);
    expect(hasAccess('/work-orders', 'PRODUCTION_USER')).toBe(false);
    expect(hasAccess('/notifications', 'PROCUREMENT_USER')).toBe(false);
    expect(hasAccess('/work-orders', 'PROCUREMENT_USER')).toBe(false);
  });

  it('keeps the same User Management permission screen keys', () => {
    const expected = [...notificationUrls, ...workOrderUrls];
    const screens = getRoleScreenList().filter(screen => expected.includes(screen.key));
    expect(screens).toHaveLength(expected.length);
    expect(new Set(screens.map(screen => screen.key))).toEqual(new Set(expected));

    const groups = getRoleScreenGroups();
    expect(groups.find(group => group.label === 'Notifications')?.screens.map(screen => screen.key)).toEqual(notificationUrls);
    expect(groups.find(group => group.label === 'Work Orders')?.screens.map(screen => screen.key)).toEqual(workOrderUrls);
  });
});
