import { useSyncExternalStore } from 'react';

type ActivityKind = 'read' | 'write' | 'silent';
const requests = new Map<symbol, ActivityKind>();
const listeners = new Set<() => void>();

// Only request counts/types are observed. No destinations, credentials or payloads.
export function getSapActivity() {
  const kinds = [...requests.values()].filter(kind => kind !== 'silent');
  return kinds.length === 0 ? 'idle' : kinds.includes('write') ? 'processing' : 'loading';
}

function publish() {
  listeners.forEach(listener => { try { listener(); } catch { /* Rendering must not affect transport. */ } });
}

export function beginSapRequest(kind: ActivityKind = 'read') {
  const id = Symbol();
  requests.set(id, kind);
  publish();
  // Each call owns its cleanup; duplicate cleanup cannot clear another call.
  return () => { if (requests.delete(id)) publish(); };
}

export async function trackSapRequest<T>(request: () => Promise<T>, kind: ActivityKind = 'read'): Promise<T> {
  const end = beginSapRequest(kind);
  try { return await request(); }
  finally { end(); }
}

export function useSapBusy() {
  return useSyncExternalStore(
    subscribe,
    getSapActivity,
    () => 'idle',
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function isSapActivityScreen(path: string) {
  return ['/work-orders', '/notifications', '/order-confirmation', '/measuring-documents']
    .some(prefix => path === prefix || path.startsWith(`${prefix}/`));
}