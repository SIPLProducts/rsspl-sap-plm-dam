import { toast as appToast } from 'sonner';
import { showNotificationActionAlert, type NotificationActionResult } from '@/lib/notificationActionAlert';

const isHtml = (text: string) => /<!doctype\s+html|<\/?(?:html|head|body|title|h[1-6]|div|p|img|table|style|script)\b/i.test(text);

/** Work Order presentation boundary only; never changes SAP bodies or business results. */
export function workOrderMessage(message: string): string {
  let candidate: unknown = message;
  // Known proxy/message envelopes, including JSON-encoded SAP HTML. Bound the traversal.
  for (let depth = 0; depth < 6; depth++) {
    if (typeof candidate === 'string') {
      if (isHtml(candidate) && !/^[\s]*[\[{\"]/.test(candidate)) break;
      try { candidate = JSON.parse(candidate); } catch { break; }
    } else if (candidate && typeof candidate === 'object') {
      const row = Array.isArray(candidate) ? candidate[0] : candidate;
      if (!row || typeof row !== 'object') break;
      const key = ['body', 'MESSAGE', 'MSGTXT', 'message', 'error'].find(name => name in row);
      if (!key) break;
      candidate = (row as Record<string, unknown>)[key];
    } else break;
  }
  if (typeof candidate !== 'string' || !isHtml(candidate)) return message;
  // Remove image data before parsing; detached parsing never inserts SAP HTML into the UI.
  const html = candidate.replace(/<(?:img|link|meta|iframe|object|embed)\b[^>]*>/gi, '')
    .replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, img, svg, iframe, object, embed, footer, pre, code').forEach(node => node.remove());
  const clean = (text: string) => text.replace(/data:[^\s]*|[A-Za-z0-9+/=]{100,}/g, '')
    .replace(/(?:©|&copy;)\s*\d{4}\s*SAP[\s\S]*|SAP SE,?\s*All rights reserved\.?/gi, '')
    .replace(/\s+/g, ' ').trim();
  const title = clean(doc.querySelector('h1, h2')?.textContent || doc.title || '');
  const text = clean(doc.body.textContent || '');
  const reason = text.startsWith(title) ? text.slice(title.length).trim() : text;
  const summary = [title, reason].filter(Boolean).join(' — ');
  return summary ? `SAP error: ${summary.slice(0, 300)}${summary.length > 300 ? '…' : ''}`
    : 'SAP returned an error page. Check the response in API Settings for details.';
}

/** Use raw HTML only when a business parser omitted it; retain its existing fallback otherwise. */
export function workOrderFailureMessage(raw: string, fallback: string): string {
  const readable = workOrderMessage(raw);
  return readable !== raw ? readable : fallback;
}

// Keep existing popup options and successes; format errors/warnings at the last display boundary.
export const workOrderToast = {
  ...appToast,
  error: (message: string, options?: Parameters<typeof appToast.error>[1]) => appToast.error(workOrderMessage(message), options),
  warning: (message: string, options?: Parameters<typeof appToast.warning>[1]) => appToast.warning(workOrderMessage(message), options),
};

export function showWorkOrderActionAlert(result: NotificationActionResult, target?: HTMLElement) {
  return showNotificationActionAlert({ ...result, message: workOrderMessage(result.message),
    refreshMessage: result.refreshMessage ? workOrderMessage(result.refreshMessage) : undefined }, target);
}
