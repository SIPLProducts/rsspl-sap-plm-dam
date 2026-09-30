import { buildRequestBody, callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export const CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD = {
  ACTION: 'CREATE',
  TPLNR: '',
  EQART: '',
  START_FROM: '',
  IWERK: '',
  KTX01: '',
  SWERK: '',
  STORT: '',
  BEBER: '',
  LGWID: '',
  KOSTL: '',
  BUKRS: '',
  TPLKZ: '',
  FLTYP: '',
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
};

export const CREATE_FUNCTIONAL_LOCATION_SAMPLE_RESPONSE = [{
  MSGTXT: 'Functional Location 1131-15 created successfully using Structure Indicator RSPL',
  NUMBER: '200',
  STATUS: 'SUCCE',
}];

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const text = (value: unknown) => String(value ?? '').trim();

const cloneRecord = (value: unknown): Record<string, unknown> =>
  JSON.parse(JSON.stringify(asRecord(value))) as Record<string, unknown>;

const matchingKey = (target: Record<string, unknown>, incomingKey: string) =>
  Object.keys(target).find(key => key.toLowerCase() === incomingKey.toLowerCase());

/** Overlay screen values onto the active endpoint's complete configured template. */
export const buildCreateFunctionalLocationPayload = (
  config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>,
  screenValues: unknown,
) => {
  const template = buildRequestBody(config) ?? cloneRecord(CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD);
  const rootKey = String(config.bodyRootKey || '').trim();
  const root = cloneRecord(template);
  const configured = rootKey ? cloneRecord(root[rootKey]) : root;
  const incomingRoot = asRecord(screenValues);
  const incoming = rootKey && incomingRoot[rootKey] !== undefined
    ? asRecord(incomingRoot[rootKey])
    : incomingRoot;

  Object.entries(incoming).forEach(([incomingKey, value]) => {
    const configuredKey = matchingKey(configured, incomingKey);
    if (configuredKey && value !== undefined) configured[configuredKey] = value;
  });

  const normalized = normalizeCreateFunctionalLocationPayload(configured);
  Object.keys(configured).forEach(key => {
    const normalizedKey = matchingKey(normalized, key);
    configured[key] = normalizedKey ? normalized[normalizedKey] : configured[key];
  });
  return rootKey ? { ...root, [rootKey]: configured } : configured;
};

export const normalizeCreateFunctionalLocationPayload = (payload: unknown) => {
  const source = asRecord(payload);
  const read = (...keys: string[]) => {
    const key = keys.map(candidate => matchingKey(source, candidate)).find(Boolean);
    return key ? source[key] : undefined;
  };
  return {
    ACTION: text(read('ACTION')) || CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD.ACTION,
    TPLNR: text(read('TPLNR', 'FUNCLOC')),
    EQART: text(read('EQART')),
    START_FROM: text(read('START_FROM')),
    IWERK: text(read('IWERK')),
    KTX01: text(read('KTX01')),
    SWERK: text(read('SWERK')),
    STORT: text(read('STORT')),
    BEBER: text(read('BEBER')),
    LGWID: text(read('LGWID')),
    KOSTL: text(read('KOSTL')),
    BUKRS: text(read('BUKRS')),
    TPLKZ: text(read('TPLKZ')),
    FLTYP: text(read('FLTYP', 'EQTYP')),
    TPLMA: text(read('TPLMA')),
    ACQUISVAL: text(read('ACQUISVAL')),
    CURRENCY: text(read('CURRENCY', 'WAERS')),
    CONSTYEAR: text(read('CONSTYEAR')),
    CONSTMONTH: text(read('CONSTMONTH', 'BAUMM')),
    ABCINDIC: text(read('ABCINDIC', 'ABCKZ')),
    SORTFIELD: text(read('SORTFIELD', 'EQFNR')),
    PLANGROUP: text(read('PLANGROUP', 'INGRP')),
    CATPROFILE: text(read('CATPROFILE', 'RBNR')),
    READ_CRNAM: text(read('READ_CRNAM', 'ERNAM')),
    READ_CRDAT: text(read('READ_CRDAT', 'ERDAT')).replace(/-/g, ''),
    POSNR: text(read('POSNR')),
    EQINSTALL: text(read('EQINSTALL', 'IEQUI')),
    EQUIPMENT: text(read('EQUIPMENT', 'EQUNR')),
  };
};

export const callCreateFunctionalLocation = async (config: SapApiConfig, payload: unknown) => {
  const fetchConfig = { ...config, method: 'POST' } as SapApiConfig;
  return callSapViaProxy(fetchConfig, buildCreateFunctionalLocationPayload(fetchConfig, payload));
};

export const getCreateFunctionalLocationBusinessResult = (body: unknown) => {
  try {
    const parsed = typeof body === 'string' ? JSON.parse(body) : body;
    const rows = (Array.isArray(parsed) ? parsed : [parsed])
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object');
    const failure = rows.find(item => {
      const status = String(item.STATUS ?? '').toUpperCase();
      const number = String(item.NUMBER ?? '').trim();
      const message = String(item.MSGTXT ?? item.MESSAGE ?? '').trim();
      return ['FALSE', 'FAIL', 'FAILED', 'ERROR'].includes(status)
        || (number !== '' && number !== '200')
        || /internal error|error|failed/i.test(message);
    });
    const success = rows.find(item => {
      const status = String(item.STATUS ?? '').toUpperCase();
      const number = String(item.NUMBER ?? '').trim();
      const message = String(item.MSGTXT ?? item.MESSAGE ?? '').trim();
      return ['TRUE', 'SUCCE', 'SUCCESS'].includes(status) || number === '200' || /created successfully/i.test(message);
    });
    const selected = failure || success || rows[0] || {};
    return {
      failed: Boolean(failure) || !success,
      message: String(selected.MSGTXT ?? selected.MESSAGE ?? '').trim(),
      rows,
    };
  } catch {
    const message = String(body ?? '').trim();
    return { failed: !/created successfully/i.test(message) || /internal error|error|failed/i.test(message), message, rows: [] };
  }
};