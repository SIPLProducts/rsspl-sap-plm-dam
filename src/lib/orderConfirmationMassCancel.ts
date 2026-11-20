import type { SapApiConfig } from './sapConfig';
import { parseMassCreateResponse } from './orderConfirmationMassCreate';

type Row = Record<string, unknown>;
const isObj = (v: unknown): v is Row => !!v && typeof v === 'object' && !Array.isArray(v);
const parse = (t: unknown): Row => {
  try { const p = typeof t === 'string' ? JSON.parse(t || '{}') : t; return isObj(p) ? p : {}; } catch { return {}; }
};
const get = (r: Row, k: string) => { const f = Object.keys(r).find(x => x.toUpperCase() === k); return f === undefined ? undefined : r[f]; };
const str = (v: unknown) => (v === undefined || v === null ? '' : String(v).trim());

/** Identified by ACTION=MASS_CANCEL in the body template (not by name). */
export const pickMassCancelConfig = (configs: SapApiConfig[]) =>
  configs.find(c => c.status === 'Active' && String(c.method).toUpperCase() === 'POST'
    && String(get(parse(c.bodyTemplate), 'ACTION') ?? '').toUpperCase() === 'MASS_CANCEL');

export const buildMassCancelPayload = (bodyTemplate: unknown, order: string, lines: Row[]) => {
  const t = parse(bodyTemplate);
  const CONFIRMATIONS = lines
    .map(l => ({ RUECK: str(get(l, 'RUECK') ?? get(l, 'CONFIRMATION_NUMBER') ?? get(l, 'CONFIRMATION')), RMZHL: str(get(l, 'RMZHL') ?? get(l, 'CONFIRMATION_COUNTER')) }))
    .filter(c => c.RUECK);
  return { ...t, ACTION: str(get(t, 'ACTION')) || 'MASS_CANCEL', ORDER: str(order), CONFIRMATIONS };
};

/** Success only when every reply row has STATUS=TRUE. */
export const parseMassCancelResponse = parseMassCreateResponse;
