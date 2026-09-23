import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const CHANGE_FUNCTIONAL_LOCATION_FIELDS = [
  'TPLNR',
  'EQART',
  'START_FROM',
  'IWERK',
  'KTX01',
  'SWERK',
  'STORT',
  'BEBER',
  'LGWID',
  'KOSTL',
  'BUKRS',
  'TPLKZ',
  'FLTYP',
  'TPLMA',
  'ACQUISVAL',
  'CURRENCY',
  'CONSTYEAR',
  'CONSTMONTH',
  'ABCINDIC',
  'SORTFIELD',
  'PLANGROUP',
  'CATPROFILE',
  'READ_CRNAM',
  'READ_CRDAT',
  'POSNR',
  'EQINSTALL',
  'EQUIPMENT',
] as const;

export const CHANGE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD = {
  CHANGE: {
    TPLNR: '1100-RDFPIT',
    EQART: '',
    START_FROM: '',
    IWERK: '3750',
    KTX01: 'Test1',
    SWERK: '3750',
    STORT: '',
    BEBER: '',
    LGWID: '',
    KOSTL: '',
    BUKRS: '',
    TPLKZ: 'RSPL',
    FLTYP: 'M',
    TPLMA: '',
    ACQUISVAL: '',
    CURRENCY: '',
    CONSTYEAR: '',
    CONSTMONTH: '',
    ABCINDIC: '',
    SORTFIELD: '',
    PLANGROUP: '',
    CATPROFILE: '',
    READ_CRNAM: '',
    READ_CRDAT: '',
    POSNR: '',
    EQINSTALL: '',
    EQUIPMENT: '',
  },
};

export const CHANGE_FUNCTIONAL_LOCATION_SAMPLE_RESPONSE = [{
  MSGTXT: 'Functional Location 1100-RDFPIT updated successfully',
  NUMBER: '200',
  STATUS: 'SUCCESS',
}];

const parseSapBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  try { return JSON.parse(body); } catch { return body; }
};

const text = (value: unknown) => String(value ?? '').trim();

const toSapDate = (value: unknown) => {
  const clean = text(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) return clean.slice(0, 10).replace(/-/g, '');
  return clean;
};

export const normalizeChangeFunctionalLocationPayload = (payload: unknown) => {
  const root = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  const source = ((root.CHANGE && typeof root.CHANGE === 'object' ? root.CHANGE : root) || {}) as Record<string, unknown>;

  const aliases: Record<string, string[]> = {
    ABCINDIC: ['ABCKZ'],
    SORTFIELD: ['EQFNR'],
    PLANGROUP: ['INGRP'],
    CATPROFILE: ['RBNR'],
    READ_CRDAT: ['ERDAT'],
    EQINSTALL: ['IEQUI'],
    EQUIPMENT: ['EQUNR'],
  };

  const change = CHANGE_FUNCTIONAL_LOCATION_FIELDS.reduce<Record<string, string>>((acc, key) => {
    if (key === 'TPLNR') acc[key] = text(source.TPLNR ?? source.FUNCLOC);
    else if (key === 'START_FROM') acc[key] = toSapDate(source.START_FROM);
    else if (key === 'READ_CRDAT') acc[key] = toSapDate(source.READ_CRDAT ?? source.ERDAT);
    else {
      const candidates = [key, ...(aliases[key] || [])];
      const hit = candidates.map(k => text(source[k])).find(v => v !== '');
      acc[key] = hit ?? '';
    }
    return acc;
  }, {});

  return { CHANGE: change };
};

export const getSapFunctionalLocationChangeBusinessResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  const obj = first && typeof first === 'object' ? first as Record<string, unknown> : {};
  const message = String(obj.MSGTXT || (typeof parsed === 'string' ? parsed : '') || '').replace(/^"|"$/g, '').trim();
  const number = String(obj.NUMBER || '').trim();
  const status = String(obj.STATUS || '').toUpperCase();
  const success = number === '200' || ['TRUE', 'SUCCESS', 'SUCCE'].includes(status) || /updated successfully/i.test(message);

  return {
    message,
    number,
    status,
    failed: !success || status === 'FALSE' || /data is not available|no data found|not available|internal error|error|failed/i.test(message),
    success,
  };
};

export const callChangeFunctionalLocation = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapFunctionalLocationChangeBusinessResult> }> => {
  const method = (config.method || 'PUT').toUpperCase();
  const writeConfig = { ...config, method } as SapApiConfig;
  const result = await callSapViaProxy(writeConfig, normalizeChangeFunctionalLocationPayload(payload));
  return { ...result, business: getSapFunctionalLocationChangeBusinessResult(result.body) };
};
