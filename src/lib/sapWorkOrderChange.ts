import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const CHANGE_WORK_ORDER_SAMPLE_PAYLOAD = {
  CHANGE: {
    NUMBER: '00000400068',
    TEXT: 'TESTCHANG',
    PLNGRP: '910',
    MWRK_CENT: 'ERM2222',
    PLANT: '1710',
    EQUIPMET: '10000051',
    WEK_CENTR: 'RES-0100',
    OPRTTEXT: 'TEST',
    REQ_QUAN: '1',
    STR_LOC: '171A',
  },
};

const CHANGE_WORK_ORDER_FIELDS = Object.keys(CHANGE_WORK_ORDER_SAMPLE_PAYLOAD.CHANGE);

const parseSapBody = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  try { return JSON.parse(body); } catch { return body; }
};

const clonePayload = (payload: unknown): Record<string, unknown> => JSON.parse(JSON.stringify(payload || {}));

export const normalizeChangeWorkOrderPayload = (payload: unknown) => {
  const next = clonePayload(payload);
  const source = { ...((next.CHANGE as Record<string, unknown>) || next) } as Record<string, unknown>;
  if (!source.NUMBER) return clonePayload(CHANGE_WORK_ORDER_SAMPLE_PAYLOAD);

  const defaults = CHANGE_WORK_ORDER_SAMPLE_PAYLOAD.CHANGE as Record<string, unknown>;
  const change = CHANGE_WORK_ORDER_FIELDS.reduce<Record<string, unknown>>((acc, key) => {
    acc[key] = source[key] ?? defaults[key] ?? '';
    return acc;
  }, {});
  return { CHANGE: change };
};

export const getSapWorkOrderBusinessResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  const text = typeof parsed === 'string' ? parsed : JSON.stringify(parsed ?? '');
  const message = text.replace(/^"|"$/g, '').trim();

  return {
    message,
    failed: /data is not available|no data found|not available|error|failed/i.test(message),
    success: /order updated successfully|updated successfully/i.test(message),
  };
};

export const formatChangeWorkOrderSuccessMessage = (body: unknown, payload: unknown) => {
  const business = getSapWorkOrderBusinessResult(body);
  if (business.message) return business.message;

  const normalized = normalizeChangeWorkOrderPayload(payload);
  const change = normalized.CHANGE as Record<string, unknown>;
  const orderNumber = String(change.NUMBER || '').replace(/^0+/, '') || String(change.NUMBER || '').trim();
  return `${orderNumber}   ORDER UPDATED SUCCESSFULLY`.trim();
};

export const callChangeWorkOrder = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapWorkOrderBusinessResult>; displayMessage: string }> => {
  const method = (config.method || 'POST').toUpperCase();
  const writeConfig = { ...config, method } as SapApiConfig;
  const normalizedPayload = normalizeChangeWorkOrderPayload(payload);
  const result = await callSapViaProxy(writeConfig, normalizedPayload);
  return {
    ...result,
    business: getSapWorkOrderBusinessResult(result.body),
    displayMessage: formatChangeWorkOrderSuccessMessage(result.body, normalizedPayload),
  };
};