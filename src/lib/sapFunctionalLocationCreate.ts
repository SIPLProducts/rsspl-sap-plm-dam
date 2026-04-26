import { callSapViaProxy, SapApiConfig } from '@/lib/sapConfig';

export const CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD = {
  FUNCLOC: 'PLAN-005',
  EQART: '9300',
  START_FROM: '2025-02-11',
  IWERK: '1710',
  KTX01: 'Sample Equipment Description1',
  SWERK: '1710',
  STORT: 'YB_1707',
  BEBER: 'YAG',
  KOSTL: '17101101',
  BUKRS: '1710',
  TPLKZ: 'A',
  EQTYP: 'M',
  TPLMA: 'PLAN',
};

export const CREATE_FUNCTIONAL_LOCATION_SAMPLE_RESPONSE = [
  {
    MSGTXT: 'Function Location PLAN-005 created successfully',
    NUMBER: '',
    STATUS: 'TRUE',
  },
];

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const text = (value: unknown) => String(value ?? '').trim();

export const normalizeCreateFunctionalLocationPayload = (payload: unknown) => {
  const source = asRecord(payload);
  return {
    FUNCLOC: text(source.FUNCLOC),
    EQART: text(source.EQART),
    START_FROM: text(source.START_FROM),
    IWERK: text(source.IWERK),
    KTX01: text(source.KTX01),
    SWERK: text(source.SWERK),
    STORT: text(source.STORT),
    BEBER: text(source.BEBER),
    KOSTL: text(source.KOSTL),
    BUKRS: text(source.BUKRS),
    TPLKZ: text(source.TPLKZ),
    EQTYP: text(source.EQTYP),
    TPLMA: text(source.TPLMA),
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
    const message = String(item?.MSGTXT ?? '').trim();
    return { failed: status === 'FALSE' || /error|failed/i.test(message), message };
  } catch {
    return { failed: /error|failed/i.test(body), message: body.trim() };
  }
};