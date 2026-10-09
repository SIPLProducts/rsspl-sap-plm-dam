/** Deliberately excludes URLs, headers, credentials, payloads and business data. */
export interface SapReadDiagnostic {
  requestId: string;
  configId: string;
  method: string;
  sapTimeoutMs: number;
  browserDeadlineMs: number;
  elapsedMs: number;
  headersAfterMs?: number;
  proxyStatus?: number;
  sapStatus?: number;
  stage: 'waiting-for-headers' | 'reading-response' | 'completed';
  outcome: 'success' | 'sap-error' | 'proxy-error' | 'browser-timeout' | 'network-error' | 'invalid-response';
}

/** Coalesce concurrent reads, but release both successful and failed requests. */
export const createSingleFlight = <T>() => {
  let pending: Promise<T> | undefined;
  return (read: () => Promise<T>): Promise<T> => {
    if (pending) return pending;
    const request = Promise.resolve().then(read);
    pending = request;
    const clear = () => { if (pending === request) pending = undefined; };
    // Handle rejection without creating a second unhandled rejected promise.
    void request.then(clear, clear);
    return request;
  };
};