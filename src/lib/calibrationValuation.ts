/** Display-only labels: never replace the raw SAP valuation in loaded data or writes. */
export function formatCalibrationValuation(value: string | null | undefined): string {
  const code = value?.trim() ?? '';
  if (!code) return 'Not valuated';
  if (code === 'A') return 'A Accepted (OK)';
  if (code === 'R') return 'R Rejected (not OK)';
  return value ?? '';
}