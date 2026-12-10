import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { buildCancelDisplayPayload, pickCancelDisplayConfig, pickFetchDisplayConfig } from '@/lib/sapOrderConfirmation';
import { buildFetchDisplayOverview } from '@/lib/orderConfirmationDisplay';

const mk = (id: string, name: string, tpl: object) => ({ id, name, status: 'Active', method: 'PUT', endpointPath: '/dam/iw41/confirmation?sap-client=300', bodyTemplate: JSON.stringify(tpl) }) as any;
const display = mk('d', 'Display Order Confirmation', { ACTION: 'FETCH_DISPLAY', ORDER: '', CANCEL: '' });
const cancel = mk('c', 'CANCEL DISPLAY In Measuring Documents', { ACTION: 'FETCH_DISPLAY', ORDER: '210000000341', CANCEL: 'X' });

describe('Cancel Display API', () => {
  it('sends CANCEL X with the screen order', () => {
    expect(buildCancelDisplayPayload(cancel, '210000000999')).toEqual({ ACTION: 'FETCH_DISPLAY', ORDER: '210000000999', CANCEL: 'X' });
  });
  it('keeps Display and Cancel configs separate', () => {
    expect(pickCancelDisplayConfig([display, cancel])).toBe(cancel);
    expect(pickFetchDisplayConfig([cancel, display])).toBe(display);
  });
  it('maps the sample reply', () => {
    const body = readFileSync('/mnt/user-uploads/projects/ebe4c28c-0b88-4125-b822-9342e64e093d/action_order_orderDescription_pasted-2.json', 'utf8');
    const o = buildFetchDisplayOverview(body)!;
    expect(o.order).toBe('210000000341');
    const line = o.operations[0].lines[0];
    expect(o.operations[0].op).toBe('0010');
    expect([line.rueck, line.rmzhl, line.finalConf]).toEqual(['136301', '2', true]);
  });
});
