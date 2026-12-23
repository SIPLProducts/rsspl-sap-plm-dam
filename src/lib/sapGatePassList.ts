import { callSapViaProxy, getActiveSapSystem, loadSapConfigs, type SapApiConfig } from '@/lib/sapConfig';
import { findGatePassConfig, STAGES, emptyHistory, type GatePassKind, type ApprovalHistory } from '@/lib/gatePass';
import { gatePassUserId, parseGatePassReply, type GatePassResult } from '@/lib/sapGatePass';
import { parseSapBody } from '@/lib/sapNotificationChange';
import { sapDocumentDate } from '@/lib/gatePassSapDetails';

type Rec = Record<string, unknown>;
const object = (v: unknown): v is Rec => !!v && typeof v === 'object' && !Array.isArray(v);
const value = (row: Rec, key: string) => row[Object.keys(row).find(k => k.replace(/_/g, '').toLowerCase() === key.replace(/_/g, '').toLowerCase()) ?? key];
export type GatePassListRecord = Extract<GatePassResult, { ok: true }>;

/** Read configuration is separate from all action POSTs and the Report PUT. */
export function findGatePassListConfig(kind: GatePassKind, configs = loadSapConfigs()): SapApiConfig | null {
  const system = getActiveSapSystem();
  const scoped = system ? configs.filter(c => !c.system || c.system === system) : configs;
  const reads = scoped.filter(c => c.status === 'Active' && c.method === 'GET' &&
    /\/dam_form_apis\/rgp\/gatepass(?:\?|\/?$)/i.test(c.endpointPath));
  const read = reads.find(c => c.name === `Gate Pass ${kind} List`) || reads.find(c => !/^Gate Pass (RGP|NRGP) List$/i.test(c.name));
  if (read) return read;
  const connection = findGatePassConfig(kind, 'Display', scoped);
  return connection ? { ...connection, method: 'GET', bodyTemplate: JSON.stringify({ USERID: '' }) } : null;
}

export const buildGatePassListBody = (userId: string) => ({ USERID: userId.trim() });

export function parseGatePassList(body: unknown, kind: GatePassKind, includeLetterOnly = false): GatePassListRecord[] {
  const data = parseSapBody(body);
  if (!Array.isArray(data)) {
    throw new Error(object(data) && typeof data.message === 'string' ? data.message : 'SAP did not return a Gate Pass list.');
  }
  return data.filter(object).filter(row => String(value(row, 'gpType') ?? '').trim().toUpperCase() === kind &&
    (String(value(row, 'gpNo') ?? '').trim() || (includeLetterOnly && String(value(row, 'rlNo') ?? '').trim())))
    .flatMap(row => {
      const stageKeys = ['storeIncharge', 'plantScmHead', 'plantHead'];
      const rawApprovals = value(row, 'approvals');
      const approvals = object(rawApprovals) ? rawApprovals : {};
      // Only the GET array is adapted; write replies still require SAP success=true.
      const result = parseGatePassReply({ success: true, header: row, items: value(row, 'items'),
        approvals: Array.isArray(rawApprovals) ? rawApprovals : stageKeys.map((key, i) => {
          const rawStage = value(approvals, key);
          const stage = object(rawStage) ? rawStage : {};
          return { relLevel: i + 1, relDesc: STAGES[i]?.label, approverName: value(stage, 'name'), relDate: ['date', 'relDate', 'approvalDate'].map(key => sapDocumentDate(value(stage, key))).find(Boolean) || '', status: value(stage, 'status') };
        }) }, kind);
      return result.ok ? [result] : [];
    });
}

export function gatePassHistory(record: GatePassListRecord): ApprovalHistory {
  const history = emptyHistory();
  const status = record.header.gpStatus.toUpperCase();
  const level = Number(record.header.gpLevel) || 0;
  STAGES.forEach((stage, i) => {
    const approval = record.approvals.find(a => Number(a.level) === i + 1);
    const explicit = approval?.status?.toUpperCase();
    const inferred = status === 'APPROVED' || i + 1 < level ? 'approved' : i + 1 === level && status === 'REJECTED' ? 'rejected' : 'pending';
    const decision = explicit ? explicit === 'APPROVED' ? 'approved' : explicit === 'REJECTED' ? 'rejected' : 'pending' : inferred;
    const headerNames = [record.header.gpLevel1Name, record.header.gpLevel2Name, record.header.gpLevel3Name];
    const headerDates = [record.header.gpLevel1Date, record.header.gpLevel2Date, record.header.gpLevel3Date];
    history[stage.key] = { decision, name: approval?.approverName || approval?.approver || headerNames[i] || '', date: approval?.date || headerDates[i] || '' };
  });
  return history;
}

const inFlight = new Map<string, Promise<GatePassListRecord[]>>();
export function fetchGatePassList(config: SapApiConfig, kind: GatePassKind, includeLetterOnly = false): Promise<GatePassListRecord[]> {
  const body = buildGatePassListBody(gatePassUserId(config));
  const key = JSON.stringify([config.id, config.system, kind, body.USERID, includeLetterOnly]);
  const pending = inFlight.get(key);
  if (pending) return pending;
  const request = (async () => {
    const res = await callSapViaProxy({ ...config, method: 'GET' }, body, { fetchCsrfOnRead: false });
    if (res.status < 200 || res.status >= 300) throw new Error(`SAP returned HTTP ${res.status}.`);
    return parseGatePassList(res.body, kind, includeLetterOnly);
  })().finally(() => { inFlight.delete(key); });
  inFlight.set(key, request);
  return request;
}