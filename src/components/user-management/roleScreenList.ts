import { navSections } from '@/components/layout/AppSidebar';

/** Unique sidebar screens a role can be given access to. */
export const getRoleScreenList = () => {
  const all = navSections.flatMap(section => section.items.flatMap(item => item.children?.length
    ? item.children.map(child => ({ key: child.url, label: child.title }))
    : [{ key: item.url, label: item.title }]));
  return all.filter((screen, i) => all.findIndex(s => s.key === screen.key) === i);
};

/** Screens grouped by sidebar module, for the role permission picker. */
export const getRoleScreenGroups = () => {
  const groups: { label: string; screens: { key: string; label: string }[] }[] = [];
  const seen = new Set<string>();
  navSections.forEach(section => section.items.forEach(item => {
    const label = item.children?.length ? item.title : section.label;
    const list = (item.children?.length ? item.children.map(c => ({ key: c.url, label: c.title })) : [{ key: item.url, label: item.title }])
      .filter(s => !seen.has(s.key) && seen.add(s.key));
    if (!list.length) return;
    const g = groups.find(x => x.label === label);
    if (g) g.screens.push(...list); else groups.push({ label, screens: list });
  }));
  return groups;
};
