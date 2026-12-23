/** Read a service scalar without losing an explicitly cleared value. */
export const serviceValue = (row: Record<string, unknown>, ...aliases: string[]): string | undefined => {
  for (const alias of aliases) {
    const key = Object.keys(row).find(key => key.toUpperCase() === alias.toUpperCase());
    if (key !== undefined && row[key] !== undefined && row[key] !== null) return String(row[key]).trim();
  }
  return undefined;
};

/** Preserve saved identities and allocate missing line numbers per operation. */
export const withServiceLineNumbers = <T extends Record<string, unknown>>(rows: T[]): (T & { LINE: string })[] => {
  const used = new Set(rows.map(row => serviceValue(row, 'LINE', 'SRV_LINE')).filter(Boolean).map(value => String(Number(value))));
  return rows.map(row => {
    const saved = serviceValue(row, 'LINE', 'SRV_LINE');
    if (saved) return { ...row, LINE: saved };
    let next = 10;
    while (used.has(String(next))) next += 10;
    used.add(String(next));
    return { ...row, LINE: String(next) };
  });
};

export const serviceWriteFields = (row: Record<string, unknown>) => ({
  SRV_LINE: serviceValue(row, 'LINE', 'SRV_LINE') ?? '',
  TAX_TARIF: serviceValue(row, 'TAXTARIFFCODE', 'TAX_TARIFF_CODE', 'TAX_TARIF') ?? '',
});
