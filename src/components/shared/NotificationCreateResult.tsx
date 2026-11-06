import { redactNotificationCreateRequest, redactNotificationCreateResponse } from '@/lib/sapNotificationCreate';

export interface NotificationCreateResultData {
  httpStatus: number;
  configId: string;
  message: string;
  number: string;
  failed: boolean;
  reason: string;
  body: string;
  requestBody?: unknown;
}

export function NotificationCreateResult({ result }: { result: NotificationCreateResultData }) {
  return <section role="alert" aria-label="SAP creation result" className="space-y-2 border-l-2 border-destructive bg-destructive/5 px-4 py-3 text-sm">
    <h2 className="font-semibold">{result.failed ? 'SAP rejected creation' : 'Creation is unconfirmed'}</h2>
    {result.message && <p className="break-words">{result.message}</p>}
    <p>{result.reason}</p>
    {result.number && <p>Returned notification number (unconfirmed): {result.number}</p>}
    {!result.failed && <p className="text-muted-foreground">Your values are retained. Check SAP before submitting again to avoid duplicates.</p>}
    <details className="text-xs text-muted-foreground">
      <summary className="cursor-pointer">SAP response details</summary>
      <p className="mt-2 break-all">HTTP status: {result.httpStatus} · Configuration: {result.configId}</p>
      <pre aria-label="Sanitized SAP creation response" className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-all">{redactNotificationCreateResponse(result.body)}</pre>
    </details>
    {result.requestBody !== undefined && <details className="text-xs text-muted-foreground">
      <summary className="cursor-pointer">Request sent</summary>
      <pre aria-label="Sanitized Create Notification request" className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-all">{redactNotificationCreateRequest(result.requestBody)}</pre>
    </details>}
  </section>;
}
