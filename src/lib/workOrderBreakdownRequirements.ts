/** Breakdown order type (ZM02) requires Malfunction start date/time and the Breakdown indicator. */
export const BREAKDOWN_ORDER_TYPE = 'ZM02';
export const BREAKDOWN_REQUIRED_SLOTS = [
  { label: 'Malf.Start', aliases: ['AUSVN', 'STRMLFNDATE'] },
  { label: 'Malfunction Start Time', aliases: ['AUZTV', 'STRMLFNTIME'] },
  { label: 'Breakdown', aliases: ['MSAUS', 'BREAKDOWN'], checkbox: true },
] as const;

export const isBreakdownOrderType = (orderType: unknown) => String(orderType ?? '').trim().toUpperCase() === BREAKDOWN_ORDER_TYPE;

export const isBreakdownRequiredKey = (orderType: unknown, key: string) =>
  isBreakdownOrderType(orderType) && BREAKDOWN_REQUIRED_SLOTS.some(slot => (slot.aliases as readonly string[]).includes(key.toUpperCase()));

const blankValue = (v: string) => !v.trim() || /^0+[-:]?0*[-:]?0*$/.test(v.trim().replace(/[-:]/g, '')) ;

/** Returns labels of missing required fields; empty for non-breakdown order types. */
export const missingBreakdownFields = (orderType: unknown, values: { start: string; time: string; breakdown: string }): string[] => {
  if (!isBreakdownOrderType(orderType)) return [];
  const missing: string[] = [];
  if (blankValue(values.start)) missing.push('Malf.Start');
  if (blankValue(values.time)) missing.push('Malfunction Start Time');
  if (!['X', 'TRUE', '1'].includes(values.breakdown.trim().toUpperCase())) missing.push('Breakdown');
  return missing;
};

export const currentMalfunctionStart = (now = new Date()) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return { date: `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`, time: `${p(now.getHours())}:${p(now.getMinutes())}:${p(now.getSeconds())}` };
};
