import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';
import { parseSapBody } from '@/lib/sapNotificationChange';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export interface CreatePRItemInput {
  BNFPO: string;
  MATNR: string;
  MENGE: string;
  WERKS: string;
  EKGRP: string;
  PREIS: string;
  WAERS: string;
}

export interface CreatePRPayload {
  BSART: string;
  ITEM: CreatePRItemInput[];
}

export const buildCreatePRPayload = (
  header: { BSART: string },
  items: Array<Partial<CreatePRItemInput>>,
): CreatePRPayload => ({
  BSART: String(header.BSART || '').trim(),
  ITEM: items.map((it, idx) => ({
    BNFPO: String(it.BNFPO ?? String((idx + 1) * 10)).trim(),
    MATNR: String(it.MATNR ?? '').trim(),
    MENGE: String(it.MENGE ?? '').trim(),
    WERKS: String(it.WERKS ?? '1710').trim(),
    EKGRP: String(it.EKGRP ?? '001').trim(),
    PREIS: String(it.PREIS ?? '').trim(),
    WAERS: String(it.WAERS ?? 'USD').trim(),
  })),
});

const getRows = (body: unknown): Record<string, unknown>[] => {
  const parsed = parseSapBody(body);
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  return rows.filter((row): row is Record<string, unknown> => row !== null && typeof row === 'object');
};

export const extractCreatedPRNumber = (body: unknown): string => {
  const messages = getRows(body).map(r => String(r.MSGTXT || '').trim());
  for (const msg of messages) {
    const m = msg.match(/(\d{6,})/);
    if (m) return m[1];
  }
  return '';
};

export const getSapCreatePRBusinessResult = (body: unknown) => {
  const rows = getRows(body);
  const messages = rows.map(r => String(r.MSGTXT || '').trim()).filter(Boolean);
  const successRow = rows.find(r => String(r.NUMBER || '').trim() === '200');
  const createdMsg = messages.find(m => /purchase requisition.*\d+.*created/i.test(m));
  const errorMsg = messages.find(m => /error|failed|not available|invalid|rejected/i.test(m));
  const message = createdMsg || messages[0] || errorMsg || '';
  const success = !!successRow || !!createdMsg;
  return { message, success, failed: !success };
};

export const callCreatePR = async (
  config: SapApiConfig,
  payload: CreatePRPayload,
): Promise<SapProxyResult & { business: ReturnType<typeof getSapCreatePRBusinessResult> }> => {
  const writeConfig = { ...config, method: 'POST' } as SapApiConfig;
  const result = await callSapViaProxy(writeConfig, payload);
  return { ...result, business: getSapCreatePRBusinessResult(result.body) };
};
