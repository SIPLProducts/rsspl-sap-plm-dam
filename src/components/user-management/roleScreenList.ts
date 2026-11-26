import { navSections } from '@/components/layout/AppSidebar';

/** Unique sidebar screens a role can be given access to. */
export const getRoleScreenList = () => {
  const all = navSections.flatMap(section => section.items.flatMap(item => item.children?.length
    ? item.children.map(child => ({ key: child.url, label: child.title }))
    : [{ key: item.url, label: item.title }]));
  return all.filter((screen, i) => all.findIndex(s => s.key === screen.key) === i);
};
