import { callSapViaProxy, SapApiConfig } from '@/lib/sapConfig';

export const CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD = {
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
  MSGTXT: 'Functional Location 1100-RD created successfully using Structure Indicator RSPL',
  NUMBER: '200',
  STATUS: 'SUCCE',
}];

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const text = (value: unknown) => String(value ?? '').trim();

export const normalizeCreateFunctionalLocationPayload = (payload: unknown) => {
  const source = asRecord(payload);
  return {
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
  return callSapViaProxy(fetchConfig, normalizeCreateFunctionalLocationPayload(payload));
};

export const getCreateFunctionalLocationBusinessResult = (body: string) => {
  try {
    const parsed = JSON.parse(body);
    const item = Array.isArray(parsed) ? parsed[0] : parsed;
    const status = String(item?.STATUS ?? '').toUpperCase();
    const number = String(item?.NUMBER ?? '').trim();
    const message = String(item?.MSGTXT ?? '').trim();
    const success = ['TRUE', 'SUCCE', 'SUCCESS'].includes(status) || number === '200' || /created successfully/i.test(message);
    return { failed: !success || status === 'FALSE' || /internal error|error|failed/i.test(message), message };
  } catch {
    return { failed: !/created successfully/i.test(body) || /internal error|error|failed/i.test(body), message: body.trim() };
  }
};