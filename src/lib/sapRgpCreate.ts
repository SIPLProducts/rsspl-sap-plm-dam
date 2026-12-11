import { callSapViaProxy, loadSapConfigs, resolveConfig, type SapApiConfig } from '@/lib/sapConfig';
import { parseSapBody } from '@/lib/sapNotificationChange';
import { getSapSession } from '@/lib/sapLogin';

export interface RgpFormInput {
  plant: string; department: string; order: string; po: string; purpose: string;
  address: string; vehicle: string; returnDate: string; remarks: string;
}
export interface RgpRowInput { code: string; desc: string; uom: string; qty: string; equipmentNo?: string; materialType?: string }

const isRlCreate = (c: SapApiConfig) => {
  if ((c.method || '').toUpperCase() !== 'POST' || c.status !== 'Active') return false;
  if (c.name.trim().toLowerCase() === 'rl create') return true;
  try { return String(JSON.parse(c.bodyTemplate || '{}').ACTION || '').toUpperCase() === 'CREATE' && /req_letter/i.test(c.endpointPath); } catch { return false; }
};

export const findRlCreateConfig = (configs: SapApiConfig[] = loadSapConfigs()) =>
  configs.find(c => c.name.trim().toLowerCase() === 'rl create' && isRlCreate(c)) || configs.find(isRlCreate);

const configUser = (c: Partial<SapApiConfig>) => { try { return c.id ? resolveConfig(c as SapApiConfig).username.trim() : ''; } catch { return ''; } };

export const toSapDate = (iso: string) => iso.replace(/-/g, '');

/** Overlays the form onto the configured template; template-only keys are kept. */
export const buildRgpCreatePayload = (config: Pick<SapApiConfig, 'bodyTemplate'> & Partial<SapApiConfig>, f: RgpFormInput, rows: RgpRowInput[], gpType: 'RGP' | 'NRGP' = 'RGP', webUser = '') => {
  let template: Record<string, unknown> = {};
  try { template = JSON.parse(config.bodyTemplate || '{}') || {}; } catch { /* empty */ }
  const blank = Object.fromEntries(Object.keys(template).map(k => [k, typeof template[k] === 'string' ? '' : template[k]]));
  const out: Record<string, unknown> = {
    ...blank,
    ACTION: template.ACTION ?? 'CREATE',
    WEB_USER: webUser.trim() || getSapSession()?.user?.trim() || configUser(config) || String(template.WEB_USER ?? '').trim(),
    GP_TYPE: gpType,
    PLANT: f.plant.trim(), DEPARTMENT: f.department, MNTNCE_ORDER: f.order.trim(), PURCHASE_ORDER: f.po.trim(),
    PURPOSE: f.purpose.trim(), SEND_ADDRESS: f.address.trim(), VEHICLE_NO: f.vehicle.trim(),
    RETURN_DATE: toSapDate(f.returnDate), REMARKS: f.remarks.trim(),
    ITEMS: rows.filter(r => r.code || r.desc || r.qty).map(r => ({
      MAT_CODE: r.code.trim(), MAT_DESC: r.desc.trim(), EQUIPMENT_NO: (r.equipmentNo || '').trim(), MATERIAL_TYPE: (r.materialType || '').trim(), UOM: r.uom.trim(), QTY: Number(r.qty),
    })),
  };
  if (gpType === 'NRGP') for (const k of Object.keys(out)) if (/^(return_date|ret_date)$/i.test(k)) delete out[k];
  return out;
};

/** Success only when SAP affirms it (STATUS true / NUMBER 200 / MSG_TYPE S); never from HTTP 200 alone. */
export const getRgpCreateResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  const top = (Array.isArray(parsed) ? parsed : [parsed]).filter((r): r is Record<string, unknown> => !!r && typeof r === 'object');
  const get = (r: Record<string, unknown>, k: string) => {
    const key = Object.keys(r).find(x => x.toLowerCase() === k.toLowerCase());
    return key ? String(r[key] ?? '').trim() : '';
  };
  // SAP may nest its business messages in a MESSAGES array ({ TYPE, MESSAGE }).
  const nested = top.flatMap(r => {
    const key = Object.keys(r).find(x => x.toLowerCase() === 'messages');
    const list = key ? r[key] : undefined;
    return Array.isArray(list) ? list.filter((m): m is Record<string, unknown> => !!m && typeof m === 'object') : [];
  });
  const rows = [...top, ...nested];
  const type = (r: Record<string, unknown>) => get(r, 'MSG_TYPE') || (nested.includes(r) ? get(r, 'TYPE') : '');
  const message = rows.map(r => get(r, 'MSGTXT') || get(r, 'MESSAGE')).filter(Boolean).join('\n');
  const failed = rows.some(r => /^(e|a)$/i.test(type(r)) || /^false$/i.test(get(r, 'STATUS')));
  const ok = rows.some(r => /^true$/i.test(get(r, 'STATUS')) || get(r, 'NUMBER') === '200' || /^s$/i.test(type(r)));
  const rlNo = rows.map(r => get(r, 'RL_NO')).find(Boolean) || (message.match(/\b(\d{8,})\b/) || [])[1] || '';
  return { success: ok && !failed && !!message, message, rlNo };
};

export const submitRgpCreate = async (config: SapApiConfig, f: RgpFormInput, rows: RgpRowInput[], gpType: 'RGP' | 'NRGP' = 'RGP') => {
  const payload = buildRgpCreatePayload(config, f, rows, gpType);
  if (!payload.WEB_USER) payload.WEB_USER = resolveConfig(config).username.trim();
  const res = await callSapViaProxy({ ...config, method: 'POST' }, payload);
  if (res.status < 200 || res.status >= 300) {
    const r = getRgpCreateResult(res.body);
    return { success: false, message: r.message || `SAP returned HTTP ${res.status}.`, rlNo: '' };
  }
  return getRgpCreateResult(res.body);
};
