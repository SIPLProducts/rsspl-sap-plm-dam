/** Parses an Equipment QR payload ({eq, fl, plant}); null when not valid JSON object. */
export const parseQrEquipment = (text: string): { eq?: string; fl?: string; plant?: string } | null => {
  try {
    const d = JSON.parse(text.trim());
    if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    const s = (v: unknown) => (v === undefined || v === null || v === '' ? undefined : String(v));
    const r = { eq: s(d.eq), fl: s(d.fl), plant: s(d.plant) };
    return r.eq || r.fl || r.plant ? r : null;
  } catch { return null; }
};
