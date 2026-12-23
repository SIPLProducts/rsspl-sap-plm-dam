import { formatSapDocumentDate, type GatePassSapDetails } from '@/lib/gatePassSapDetails';

type Details = GatePassSapDetails & { reqName?: string; reqDate?: string; hodName?: string; hodDate?: string; hodRemarks?: string };

/** Read-only response metadata shared by screen views and their printable forms. */
export function SapDocumentPeople({ details, showStages = false, extrasOnly = false, hideHodUserAndRemarks = false, requesterNameSource = 'reqName' }: { details: Details; showStages?: boolean; extrasOnly?: boolean; hideHodUserAndRemarks?: boolean; requesterNameSource?: 'reqName' | 'preparedBy' }) {
  const fields = [
    ['Requester Name', details[requesterNameSource]], ['Requester Date', formatSapDocumentDate(details.reqDate)],
    ['HOD Name', details.hodName || details.hodUser],
    ['HOD Date', formatSapDocumentDate(details.hodDate)],
    ...(!hideHodUserAndRemarks ? [['HOD Remarks', details.hodRemarks]] : []),
  ];
  const stages = [
    ['Store Incharge', details.gpLevel1Name, details.gpLevel1Date],
    ['Plant SCM Head', details.gpLevel2Name, details.gpLevel2Date],
    ['Plant Head', details.gpLevel3Name, details.gpLevel3Date],
  ];
  return <div className="grid gap-3 sm:grid-cols-2" aria-label="SAP requester and approval details">
    {fields.filter(() => !extrasOnly).map(([label, value]) => <div key={label} className="text-sm"><span className="font-medium">{label}: </span>{value || '—'}</div>)}
    {showStages && stages.filter(([, name, date]) => name || date).map(([label, name, date]) => <div key={label} className="text-sm"><div className="font-medium">{label}</div><div>Name: {name || '—'}</div><div>Date: {formatSapDocumentDate(date) || '—'}</div></div>)}
  </div>;
}