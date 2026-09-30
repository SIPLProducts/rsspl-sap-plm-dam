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
  return {
    ACTION: text(source.ACTION),
    TPLNR: text(source.TPLNR || source.FUNCLOC),
    EQART: text(source.EQART),
    START_FROM: text(source.START_FROM),
    IWERK: text(source.IWERK),
    KTX01: text(source.KTX01),
    SWERK: text(source.SWERK),
    STORT: text(source.STORT),
    BEBER: text(source.BEBER),
    LGWID: text(source.LGWID),
    KOSTL: text(source.KOSTL),
    BUKRS: text(source.BUKRS),
    TPLKZ: text(source.TPLKZ),
    FLTYP: text(source.FLTYP ?? source.EQTYP),
    TPLMA: text(source.TPLMA),
    ACQUISVAL: text(source.ACQUISVAL),
    CURRENCY: text(source.CURRENCY ?? source.WAERS),
    CONSTYEAR: text(source.CONSTYEAR),
    CONSTMONTH: text(source.CONSTMONTH ?? source.BAUMM),
    ABCINDIC: text(source.ABCINDIC ?? source.ABCKZ),
    SORTFIELD: text(source.SORTFIELD ?? source.EQFNR),
    PLANGROUP: text(source.PLANGROUP ?? source.INGRP),
    CATPROFILE: text(source.CATPROFILE ?? source.RBNR),
    READ_CRNAM: text(source.READ_CRNAM ?? source.ERNAM),
    READ_CRDAT: text(source.READ_CRDAT ?? source.ERDAT).replace(/-/g, ''),
    POSNR: text(source.POSNR),
    EQINSTALL: text(source.EQINSTALL ?? source.IEQUI),
    EQUIPMENT: text(source.EQUIPMENT ?? source.EQUNR),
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