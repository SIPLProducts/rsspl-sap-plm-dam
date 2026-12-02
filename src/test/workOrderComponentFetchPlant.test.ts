import { describe, it, expect } from 'vitest';
import { buildComponentFetchPayload } from '@/lib/sapWorkOrderComponentFetch';
import type { SapApiConfig } from '@/lib/sapConfig';
const config = { bodyTemplate: JSON.stringify({ ACTION: 'COMPONENT_FETCH', matnr: '', PLANT: '', item_cat: '', menge: '2', activity: '', itemno: '' }), method: 'POST' } as unknown as SapApiConfig;
describe('Component Fetch plant', () => {
  it('sends the screen plant in PLANT', () => {
    const body = buildComponentFetchPayload(config, { MATNR: '500000450', PLANT: '3750' }) as Record<string, unknown>;
    expect(body.PLANT).toBe('3750');
    expect(body.matnr).toBe('500000450');
  });
});
