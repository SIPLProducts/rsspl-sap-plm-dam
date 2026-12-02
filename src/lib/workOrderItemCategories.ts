export const WORK_ORDER_ITEM_CATEGORIES: { code: string; label: string }[] = [
  { code: 'C', label: 'Compatible Unit' },
  { code: 'L', label: 'Stock item' },
  { code: 'M', label: 'Intra material' },
  { code: 'N', label: 'Non-stock item' },
  { code: 'R', label: 'Variable-size item' },
  { code: 'T', label: 'Text item' },
];

export const itemCategoryOptions = (current: unknown): { code: string; label: string }[] => {
  const value = String(current ?? '').trim();
  if (!value || WORK_ORDER_ITEM_CATEGORIES.some(o => o.code === value)) return WORK_ORDER_ITEM_CATEGORIES;
  return [...WORK_ORDER_ITEM_CATEGORIES, { code: value, label: '' }];
};
