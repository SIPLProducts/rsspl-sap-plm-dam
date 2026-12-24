export const WORK_ORDER_ORDER_TYPES: ReadonlyArray<{ code: string; description: string }> = [
  { code: 'ZM01', description: 'RSPL-Corrective Maintenance Order' },
  { code: 'ZM02', description: 'RSPL-Breakdown Maintenance Order' },
  { code: 'ZM03', description: 'RSPL-Preventive Maintenance Order' },
  { code: 'ZM04', description: 'RSPL-Calibration Maintenance Order' },
  { code: 'ZM05', description: 'RSPL-Planned Shutdown Maintenance Order' },
  { code: 'ZM06', description: 'RSPL-Condition Based Maintenance Order' },
  { code: 'ZM07', description: 'RSPL-Refurbishment Order' },
];

/** Only hide legacy types from the Actions picker, never from the loaded records. */
export const workOrderActionTypeOptions = (codes: readonly string[]): string[] =>
  [...new Set(codes.filter(code => code && !['PM01', 'RP01', 'RP02'].includes(code)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

export const workOrderTypeFilterLabel = (code: string): string => {
  const option = WORK_ORDER_ORDER_TYPES.find(option => option.code === code);
  return option ? `${code} - ${option.description}` : code;
};
