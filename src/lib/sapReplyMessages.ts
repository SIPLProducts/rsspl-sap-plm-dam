/** Collects SAP's human-readable reason from any reply shape (flat rows, MESSAGE/TEXT keys, nested RETURN/MESSAGES lists). */
const MESSAGE_KEYS = ['MSGTXT', 'MESSAGE', 'MSG', 'MSGTX', 'TEXT', 'ERROR', 'ERROR_MESSAGE', 'DESCRIPTION'];
const NESTED_KEYS = ['RETURN', 'MESSAGES', 'ERRORS', 'BODY', 'DATA', 'RESULT'];

const parse = (v: unknown): unknown => {
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return v; }
};

export const collectSapReplyMessages = (body: unknown): { messages: string[]; hasErrorType: boolean } => {
  const messages: string[] = [];
  let hasErrorType = false;
  const seen = new Set<unknown>();
  const walk = (node: unknown, depth: number) => {
    node = parse(node);
    if (!node || typeof node !== 'object' || depth > 5 || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) { node.forEach(n => walk(n, depth + 1)); return; }
    const rec = node as Record<string, unknown>;
    const upper: Record<string, unknown> = {};
    Object.keys(rec).forEach(k => { upper[k.toUpperCase()] = rec[k]; });
    const type = String(upper.TYPE ?? '').toUpperCase();
    if (type === 'E' || type === 'A') hasErrorType = true;
    for (const k of MESSAGE_KEYS) {
      const v = upper[k];
      if (typeof v === 'string' && v.trim() && !messages.includes(v.trim())) { messages.push(v.trim()); break; }
    }
    for (const k of NESTED_KEYS) if (upper[k] && typeof upper[k] !== 'string' || (k === 'BODY' && typeof upper[k] === 'string')) walk(upper[k], depth + 1);
  };
  walk(body, 0);
  return { messages, hasErrorType };
};

export const sapNoReasonMessage = (status: number) => `SAP rejected the change but gave no reason (reply code ${status}).`;
