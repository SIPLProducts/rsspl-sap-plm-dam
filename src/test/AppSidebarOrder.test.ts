import { beforeEach, describe, expect, it } from 'vitest';
import { navSections } from '@/components/layout/AppSidebar';
import { getRoleScreenGroups, getRoleScreenList } from '@/components/user-management/roleScreenList';
import { hasAccess } from '@/lib/roles';

const notificationUrls = ['/notifications', '/notifications/create', '/notifications/edit', '/notifications/display'];
const workOrderUrls = ['/work-orders', '/work-orders/create', '/work-orders/edit', '/work-orders/display'];
const confirmationUrls = ['/order-confirmation', '/order-confirmation/display', '/order-confirmation/cancel'];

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

  it('lists all three existing screens under Confirmations', () => {
    const item = operations().items.find(entry => entry.title === 'Confirmations');
    expect(item?.url).toBe('/order-confirmation');
    expect(item?.children?.map(child => child.title)).toEqual(['Order Confirmation', 'Display', 'Cancel Confirmation']);
    expect(item?.children?.map(child => child.url)).toEqual(confirmationUrls);
    expect(item?.children?.[0].match('/order-confirmation')).toBe(true);
    expect(item?.children?.[0].match('/order-confirmation/display')).toBe(false);
    expect(item?.children?.[1].match('/order-confirmation/display')).toBe(true);
    expect(item?.children?.[2].match('/order-confirmation/cancel')).toBe(true);
  });

  it('keeps Confirmation role access unchanged', () => {
    for (const role of ['ADMIN', 'PLANNER', 'TECHNICIAN', 'VIEWER'] as const) {
      confirmationUrls.forEach(url => expect(hasAccess(url, role)).toBe(true));
    }
    for (const role of ['PRODUCTION_USER', 'PROCUREMENT_USER'] as const) {
      confirmationUrls.forEach(url => expect(hasAccess(url, role)).toBe(false));
    }
  });

  it('derives the Confirmations User Management group from the same three routes', () => {
    const screens = getRoleScreenList().filter(screen => confirmationUrls.includes(screen.key));
    expect(screens.map(screen => screen.key)).toEqual(confirmationUrls);
    expect(getRoleScreenGroups().find(group => group.label === 'Confirmations')?.screens.map(screen => screen.key)).toEqual(confirmationUrls);
  });
});
