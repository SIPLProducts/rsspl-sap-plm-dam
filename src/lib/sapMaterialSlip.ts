// SAP-backed Material Issue / Return Slip print-form lookup (DAM FORM API mat_issue_ret).
import { callSapViaProxy, loadSapConfigs, type SapApiConfig } from '@/lib/sapConfig';
import type { LookupResult, Reservation, ReservationLookupService, SlipKind } from './materialSlip';

const MAT_PATH = '/dam_form_apis/mat_issue_ret/mat?sap-client=300';

const make = (id: string, name: string, description: string, issue: boolean) => ({
  id, name, description, module: 'Material Reservation Slip', baseUrl: '', endpointPath: MAT_PATH, method: 'POST',
  authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
  status: 'Active' as const, username: 'SARVIINFO4', password: '', connectionModeUrl: '', connectionModePassword: '',
  fields: [],
  bodyTemplate: JSON.stringify({ RSNUM: '76504', P_ISSUE: issue ? 'X' : '', P_RETURN: issue ? '' : 'X' }, null, 2),
  bodyRootKey: '',
});

export const MATERIAL_SLIP_CONFIGS = [
  make('mat-issue-slip', 'Material Issue Slip Print Form', 'Fetch reservation data for the Material Issue Slip', true),
  make('mat-return-slip', 'Material Return Slip Print Form', 'Fetch reservation data for the Material Return Slip', false),
];

export const missingMaterialSlipConfigs = (existing: Array<{ name: string }>) =>
  MATERIAL_SLIP_CONFIGS.filter(cfg => !existing.some(e => e.name.trim().toLowerCase() === cfg.name.toLowerCase()));

const flagKey = (kind: SlipKind) => (kind === 'issue' ? 'P_ISSUE' : 'P_RETURN');

const parseTemplate = (c: SapApiConfig): Record<string, unknown> => {
  try { const v = JSON.parse(c.bodyTemplate || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
};
const getCI = (o: Record<string, unknown>, k: string) => {
  const key = Object.keys(o).find(x => x.toLowerCase() === k.toLowerCase());
  return key ? o[key] : undefined;
};

/** Active POST card whose template flags this slip kind with "X". */
export const selectMaterialSlipConfig = (kind: SlipKind, configs: SapApiConfig[] = loadSapConfigs()) =>
  configs.find(c => c.status === 'Active' && c.method?.toUpperCase() === 'POST'
    && /mat_issue_ret/i.test(c.endpointPath || '')
    && String(getCI(parseTemplate(c), flagKey(kind)) ?? '').toUpperCase() === 'X');

/** Overlay RSNUM and the slip flags on the configured template (keeps configured key casing). */
export const buildMaterialSlipPayload = (c: SapApiConfig, kind: SlipKind, rsnum: string) => {
  const t = parseTemplate(c);
  const set = (k: string, v: string) => { const key = Object.keys(t).find(x => x.toLowerCase() === k.toLowerCase()) ?? k; t[key] = v; };
  set('RSNUM', rsnum);
  set('P_ISSUE', kind === 'issue' ? 'X' : '');
  set('P_RETURN', kind === 'return' ? 'X' : '');
  return t;
};

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v).trim());

export const MIDDLEWARE_OFFLINE_MESSAGE =
  'Middleware proxy is offline or unreachable. Ensure the local middleware server and ngrok tunnel are running.';

/** Detects ngrok / proxy offline pages returned instead of SAP JSON. */
export const isProxyOfflineBody = (raw: unknown): boolean => {
  const text = typeof raw === 'string' ? raw : '';
  return /ERR_NGROK_\d+|endpoint is offline|tunnel .* not found/i.test(text);
};

export const parseMaterialSlipResponse = (kind: SlipKind, rsnum: string, raw: unknown): LookupResult => {
  let body: unknown = raw;
  if (typeof raw === 'string') { try { body = raw.trim() ? JSON.parse(raw) : null; } catch { body = null; } }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, reason: 'error', message: 'SAP returned an unreadable response.' };
  }
  const b = body as Record<string, unknown>;
  const status = str(getCI(b, 'STATUS'));
  const message = str(getCI(b, 'MESSAGE'));
  if (!/^(success|true)$/i.test(status)) {
    return { ok: false, reason: /not\s*found|no\s*data|does not exist/i.test(message) ? 'not_found' : 'error', message: message || `Reservation ${rsnum} could not be retrieved.` };
  }
  const h = (getCI(b, 'HEADER') as Record<string, unknown>) || {};
  const items = (getCI(b, 'ITEMS') as Array<Record<string, unknown>>) || [];
  const bwart = str(getCI(h, 'BWART'));
  const qtyKey = kind === 'issue' ? 'REQUIRED_QTY' : 'RETURNED_QTY';
  const reservation: Reservation = {
    reservationNo: str(getCI(h, 'RSNUM')) || str(getCI(b, 'RSNUM')) || rsnum,
    plant: str(getCI(h, 'WERKS')),
    plantName: str(getCI(h, 'PLANT_NAME')),
    date: str(getCI(h, 'DATE') ?? getCI(h, 'BDTER')),
    maintenanceOrder: str(getCI(h, 'AUFNR')),
    items: (Array.isArray(items) ? items : [])
      .slice()
      .sort((a, z) => Number(getCI(a, 'SNO') ?? 0) - Number(getCI(z, 'SNO') ?? 0))
      .map(i => ({
        materialCode: str(getCI(i, 'MATNR')),
        materialDescription: str(getCI(i, 'MAKTX')),
        uom: str(getCI(i, 'MEINS')),
        requiredQty: str(getCI(i, qtyKey) ?? getCI(i, 'REQUIRED_QTY') ?? getCI(i, 'RETURNED_QTY') ?? getCI(i, 'MENGE') ?? getCI(i, 'BDMNG')),
        movementType: str(getCI(i, 'BWART')) || bwart,
      })),
  };
  return { ok: true, reservation, source: 'sap' };
};

export const createSapReservationService = (kind: SlipKind): ReservationLookupService => ({
  source: 'sap',
  async lookup(rsnum) {
    const cfg = selectMaterialSlipConfig(kind);
    if (!cfg) {
      return { ok: false, reason: 'unavailable', message: `The "${kind === 'issue' ? 'Material Issue' : 'Material Return'} Slip Print Form" API is not active in SAP API Settings.` };
    }
    try {
      const res = await callSapViaProxy({ ...cfg, method: 'POST' }, buildMaterialSlipPayload(cfg, kind, rsnum));
      if (isProxyOfflineBody(res.body) || res.status === 502 || res.status === 503 || res.status === 504) {
        return { ok: false, reason: 'unavailable', message: MIDDLEWARE_OFFLINE_MESSAGE };
      }
      const parsed = parseMaterialSlipResponse(kind, rsnum, res.body);
      if (res.status < 200 || res.status >= 300) {
        return { ok: false, reason: 'error', message: parsed.ok === false ? parsed.message : `SAP returned HTTP ${res.status}.` };
      }
      return parsed;
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      if (!msg || /failed to fetch|networkerror|load failed|network request failed|err_ngrok|offline|abort/i.test(msg)) {
        return { ok: false, reason: 'unavailable', message: MIDDLEWARE_OFFLINE_MESSAGE };
      }
      return { ok: false, reason: 'unavailable', message: msg };
    }
  },
});
