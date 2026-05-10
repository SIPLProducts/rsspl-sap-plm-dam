import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';
import { extractSapRows, parseSapBody, stripSapLeadingZeros } from '@/lib/sapNotificationChange';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export interface PRListFilters {
  WERKS?: string;
  EKGRP?: string;
  BANFN?: string;
  AFNAM?: string;
  MATNR?: string;
  MATKL?: string;
  BLART?: string;
  EEIND?: string;
  FRGDT?: string;
}

export type PRListMode = 'all' | 'pending' | 'released' | 'created' | 'convertedPO' | 'notConvertedPO';

const MODE_FLAGS: Record<PRListMode, Partial<Record<'PR_REL'|'PR_NREL'|'PR_CPO'|'PR_NCPO'|'PR_CREATED', string>>> = {
  all: { PR_CREATED: 'X' },
  created: { PR_CREATED: 'X' },
  released: { PR_REL: 'X' },
  pending: { PR_NREL: 'X' },
  convertedPO: { PR_CPO: 'X' },
  notConvertedPO: { PR_NCPO: 'X' },
};

export const buildPRListPayload = (filters: PRListFilters = {}, mode: PRListMode = 'all') => {
  const flags = MODE_FLAGS[mode] || {};
  return {
    WERKS: filters.WERKS ?? '1710',
    EKGRP: filters.EKGRP ?? '',
    BANFN: filters.BANFN ?? '',
    AFNAM: filters.AFNAM ?? '',
    MATNR: filters.MATNR ?? '',
    MATKL: filters.MATKL ?? '',
    BLART: filters.BLART ?? 'VNB',
    EEIND: filters.EEIND ?? '',
    FRGDT: filters.FRGDT ?? '',
    PR_REL: flags.PR_REL ?? '',
    PR_NREL: flags.PR_NREL ?? '',
    PR_CPO: flags.PR_CPO ?? '',
    PR_NCPO: flags.PR_NCPO ?? '',
    PR_CREATED: flags.PR_CREATED ?? '',
    EF: '',
  };
};

const fmtDate = (v: unknown): string => {
  const s = String(v ?? '').trim();
  if (!s) return '';
  // YYYYMMDD
  if (/^\d{8}$/.test(s)) return `${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}`;
  // ISO YYYY-MM-DD or with timestamp
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (m) return m[1];
  // SAP /Date(ms)/
  const epoch = s.match(/\/Date\((-?\d+)\)\//);
  if (epoch) {
    const d = new Date(parseInt(epoch[1], 10));
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  return s;
};

export interface PRItemRow {
  BNFPO: string;
  MATNR: string;
  TXZ01: string;
  MENGE: number;
  MEINS: string;
  MATKL: string;
  EEIND: string;
  WERKS: string;
  EKGRP: string;
  BSART: string;
  EBELN_PO: string;
  BEDAT: string;
  FRGGR: string;
  FRGST: string;
  FRGKZ: string;
  FRGDT: string;
  AFNAM: string;
  LOEKZ: string;
}

export interface PRGrouped {
  BANFN: string;
  BADAT: string;
  WERKS: string;
  EKGRP: string;
  BSART: string;
  AFNAM: string;
  Description: string;
  ItemCount: number;
  TotalQty: number;
  ReleaseStatus: 'Released' | 'Not Released' | 'Converted to PO' | 'Deleted';
  FRGKZ: string;
  FRGDT: string;
  EBELN_PO: string;
  Items: PRItemRow[];
}

const deriveStatus = (items: PRItemRow[]): PRGrouped['ReleaseStatus'] => {
  if (items.every(i => i.LOEKZ && i.LOEKZ !== '')) return 'Deleted';
  if (items.some(i => i.EBELN_PO)) return 'Converted to PO';
  if (items.some(i => i.FRGKZ === '2')) return 'Released';
  return 'Not Released';
};

export const parsePRListResponse = (body: unknown): PRGrouped[] => {
  const parsed = parseSapBody(body);
  const rows = extractSapRows(parsed);
  if (!rows.length) return [];

  const items: PRItemRow[] = rows.map(r => ({
    BNFPO: stripSapLeadingZeros(r.BNFPO),
    MATNR: stripSapLeadingZeros(r.MATNR),
    TXZ01: String(r.TXZ01 ?? ''),
    MENGE: Number(r.MENGE ?? 0),
    MEINS: String(r.MEINS ?? ''),
    MATKL: String(r.MATKL ?? ''),
    EEIND: fmtDate(r.EEIND),
    WERKS: String(r.WERKS ?? ''),
    EKGRP: String(r.EKGRP ?? ''),
    BSART: String(r.BSART ?? ''),
    EBELN_PO: String(r.EBELN_PO ?? '').trim(),
    BEDAT: fmtDate(r.BEDAT),
    FRGGR: String(r.FRGGR ?? ''),
    FRGST: String(r.FRGST ?? ''),
    FRGKZ: String(r.FRGKZ ?? '').trim(),
    FRGDT: fmtDate(r.FRGDT),
    AFNAM: String(r.AFNAM ?? ''),
    LOEKZ: String(r.LOEKZ ?? '').trim(),
  }));

  // Group by BANFN
  const groups = new Map<string, { meta: Record<string, unknown>; items: PRItemRow[] }>();
  rows.forEach((r, idx) => {
    const banfn = stripSapLeadingZeros(r.BANFN);
    if (!groups.has(banfn)) groups.set(banfn, { meta: r, items: [] });
    groups.get(banfn)!.items.push(items[idx]);
  });

  const out: PRGrouped[] = [];
  groups.forEach((g, banfn) => {
    const first = g.items[0];
    const status = deriveStatus(g.items);
    out.push({
      BANFN: banfn,
      BADAT: fmtDate(g.meta.BADAT),
      WERKS: first?.WERKS || '',
      EKGRP: first?.EKGRP || '',
      BSART: first?.BSART || '',
      AFNAM: first?.AFNAM || '',
      Description: first?.TXZ01 || '',
      ItemCount: g.items.length,
      TotalQty: g.items.reduce((s, i) => s + (Number.isFinite(i.MENGE) ? i.MENGE : 0), 0),
      ReleaseStatus: status,
      FRGKZ: first?.FRGKZ || '',
      FRGDT: first?.FRGDT || '',
      EBELN_PO: g.items.find(i => i.EBELN_PO)?.EBELN_PO || '',
      Items: g.items,
    });
  });

  return out;
};

export const callPRList = async (
  config: SapApiConfig,
  payload: ReturnType<typeof buildPRListPayload>,
): Promise<SapProxyResult & { rows: PRGrouped[] }> => {
  const writeConfig = { ...config, method: 'POST' } as SapApiConfig;
  const result = await callSapViaProxy(writeConfig, payload);
  return { ...result, rows: parsePRListResponse(result.body) };
};

export const callPendingPR = callPRList;

// Module-level cache so the Change page can hydrate live PRs that the
// list page just fetched without re-calling the SAP proxy.
const liveCache = new Map<string, PRGrouped>();
export const cacheLivePRs = (rows: PRGrouped[]) => {
  rows.forEach(r => liveCache.set(r.BANFN, r));
};
export const getCachedLivePR = (banfn: string): PRGrouped | undefined => liveCache.get(banfn);
