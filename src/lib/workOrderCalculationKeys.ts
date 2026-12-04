export const WORK_ORDER_CALCULATION_KEYS: { code: string; label: string }[] = [
  { code: '0', label: 'Maintain manually' },
  { code: '1', label: 'Calculate duration' },
  { code: '2', label: 'Calculate work' },
  { code: '3', label: 'Calculate number of capacities' },
];

/** Create Work Order: new operations start on "2 Calculate work"; the user can still change it. */
export const DEFAULT_WORK_ORDER_CALCULATION_KEY = '2';

export const calculationKeyOptions = (current: unknown): { code: string; label: string }[] => {
  const value = String(current ?? '').trim();
  if (!value || WORK_ORDER_CALCULATION_KEYS.some(o => o.code === value)) return WORK_ORDER_CALCULATION_KEYS;
  return [...WORK_ORDER_CALCULATION_KEYS, { code: value, label: '' }];
};
