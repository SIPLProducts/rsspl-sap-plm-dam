import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ error: vi.fn(), warning: vi.fn(), success: vi.fn(), alert: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: mocks.error, warning: mocks.warning, success: mocks.success } }));
vi.mock('@/lib/notificationActionAlert', () => ({ showNotificationActionAlert: mocks.alert }));
import { workOrderMessage, workOrderFailureMessage, workOrderToast, showWorkOrderActionAlert } from '@/lib/workOrderFeedback';
const html = '<!DOCTYPE html><html><head><title>500 Internal Server Error</title><style>.secret{}</style></head><body><h1>500 Internal Server Error</h1><p>Service unavailable &amp; unable to process request.</p><img src="data:image/png;base64,' + 'A'.repeat(5000) + '"><script>alert(1)</script><footer>© 2026 SAP SE, All rights reserved.</footer></body></html>';
beforeEach(() => vi.clearAllMocks());
describe('Work Order display-only SAP errors', () => {
  it.each([html, JSON.stringify(html), JSON.stringify({body: html}), JSON.stringify({body: JSON.stringify({error: html})})])('summarizes HTML and known proxy envelopes', input => {
    expect(workOrderMessage(input)).toBe('SAP error: 500 Internal Server Error — Service unavailable & unable to process request.');
  });
  it.each(['401 Unauthorized', '404 Not Found', '403 Forbidden'])('preserves the actual error title %s', title => {
    expect(workOrderMessage(`<html><body><h1>${title}</h1></body></html>`)).toBe(`SAP error: ${title}`);
  });
  it.each(['SAP rejected the order.', 'Quantity must be < 10', 'Connection failed (502)', '', '{"error":"Invalid order"}'])('leaves non-HTML messages unchanged', input => expect(workOrderMessage(input)).toBe(input));
  it('does not invent an error code or reason', () => expect(workOrderMessage('<html><body><img src="x"></body></html>')).toBe('SAP returned an error page. Check the response in API Settings for details.'));
  it('recovers HTML omitted by a write parser without replacing normal business errors', () => {
    expect(workOrderFailureMessage(html, 'No reason provided')).toBe(workOrderMessage(html));
    expect(workOrderFailureMessage('{"STATUS":"FALSE"}', 'Quantity invalid')).toBe('Quantity invalid');
  });
  it('bounds long readable error pages', () => expect(workOrderMessage('<html><body><h1>Error</h1><p>'+ 'reason '.repeat(300) +'</p></body></html>').length).toBeLessThanOrEqual(312));
  it('preserves options and normal success messages', () => {
    workOrderToast.error(html, { duration: 10000 }); workOrderToast.warning(html); workOrderToast.success('Order saved');
    expect(mocks.error).toHaveBeenCalledWith(workOrderMessage(html), { duration: 10000 });
    expect(mocks.warning).toHaveBeenCalledWith(workOrderMessage(html), undefined);
    expect(mocks.success).toHaveBeenCalledWith('Order saved');
  });
  it('formats action alerts without changing success/data/target or original results', () => {
    const result = { success: false, message: html, data: { body: html }, refreshMessage: html };
    showWorkOrderActionAlert(result, document.body);
    expect(mocks.alert).toHaveBeenCalledWith({ ...result, message: workOrderMessage(html), refreshMessage: workOrderMessage(html) }, document.body);
    expect(result.message).toBe(html); expect(result.data.body).toBe(html);
  });
});
