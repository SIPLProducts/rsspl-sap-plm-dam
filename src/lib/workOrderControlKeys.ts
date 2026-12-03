/** Allowed Control Key (STEUS) options for Work Order operations. */
export const WORK_ORDER_CONTROL_KEYS = ['PM01', 'PM03'] as const;

/** Options to show: the allowed list, plus the current SAP value when it is not in it. */
export const controlKeyOptions = (current: unknown): string[] => {
  const value = String(current ?? '').trim();
  const list: string[] = [...WORK_ORDER_CONTROL_KEYS];
  return value && !list.includes(value) ? [...list, value] : list;
};

/** Control Key preselected on new Work Order operation rows. */
export const DEFAULT_WORK_ORDER_CONTROL_KEY = 'PM01';

/** Work Unit (ARBEH) and Duration Unit (DAUNE) preselected on new Work Order operation rows. */
export const DEFAULT_WORK_ORDER_OPERATION_UNIT = 'H';
