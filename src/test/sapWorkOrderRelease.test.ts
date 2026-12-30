import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  callSapViaProxy,
  DEFAULT_MIDDLEWARE,
  fetchMiddlewareSettings,
  fetchSapConfigs,
  fetchSapSystems,
  getActiveConfigs,
  getActiveSapSystem,
  type SapApiConfig,
} from '@/lib/sapConfig';
import {
  buildWorkOrderReleasePayload,
  getSapWorkOrderReleaseBusinessResult,
  selectWorkOrderReleaseConfig,
  releaseWorkOrder,
} from '@/lib/sapWorkOrderRelease';

const config = (overrides: Partial<SapApiConfig>): SapApiConfig => ({
  id: '1', name: 'Work Order Release', system: 'DEV', status: 'Active', method: 'POST',
  endpointPath: '/dam/workorder/order', bodyTemplate: '', ...overrides,
} as SapApiConfig);

vi.mock('@/lib/sapConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sapConfig')>();
  return {
    ...actual,
    callSapViaProxy: vi.fn(),
    fetchSapConfigs: vi.fn(),
    fetchSapSystems: vi.fn(),
    fetchMiddlewareSettings: vi.fn(),
    getActiveConfigs: vi.fn(),
    getActiveSapSystem: vi.fn(),
  };
});

const releaseRequestConfig = config({
  id: 'release-request',
  bodyTemplate: '{"release":{"aufnr":"000000000000","ZUSER_ID":"STALE_USER","PLANT":"3750"}}',
  username: 'CONNECTION_USER',
});
const releaseSuccess = {
  status: 200,
  headers: {},
  body: JSON.stringify([{ MSGTXT: 'Released', NUMBER: '200', STATUS: 'TRUE' }]),
};

beforeEach(() => {
  localStorage.setItem('sap_session', JSON.stringify({ user: ' RELEASE_USER ' }));
  vi.mocked(fetchSapConfigs).mockResolvedValue([]);
  vi.mocked(fetchSapSystems).mockResolvedValue([]);
  vi.mocked(fetchMiddlewareSettings).mockResolvedValue({ ...DEFAULT_MIDDLEWARE });
  vi.mocked(getActiveConfigs).mockReturnValue([releaseRequestConfig]);
  vi.mocked(getActiveSapSystem).mockReturnValue('DEV');
});

afterEach(() => {
  vi.resetAllMocks();
  localStorage.removeItem('sap_session');
});

describe('selectWorkOrderReleaseConfig', () => {
  const release = config({ id: 'rel', bodyTemplate: '{"release":{"aufnr":""}}' });
  const equipment = config({ id: 'eq', name: 'Equipment Fetch In Work Order', bodyTemplate: '{"AUTO":{"EQUNR":""}}' });
  const controlKey = config({ id: 'ck', bodyTemplate: '{"KEY":{"ARBPL":""}}' });

  it('picks the active POST order config whose template has a release root key', () => {
    expect(selectWorkOrderReleaseConfig([equipment, controlKey, release], 'DEV')?.id).toBe('rel');
  });

  it('ignores AUTO/KEY lookups, inactive configs, other methods and other systems', () => {
    expect(selectWorkOrderReleaseConfig([equipment, controlKey], 'DEV')).toBeUndefined();
    expect(selectWorkOrderReleaseConfig([config({ bodyTemplate: '{"release":{"aufnr":""}}', status: 'Inactive' })], 'DEV')).toBeUndefined();
    expect(selectWorkOrderReleaseConfig([config({ bodyTemplate: '{"release":{"aufnr":""}}', method: 'PUT' })], 'DEV')).toBeUndefined();
    expect(selectWorkOrderReleaseConfig([config({ bodyTemplate: '{"release":{"aufnr":""}}', system: 'PRD' })], 'DEV')).toBeUndefined();
  });
});

describe('buildWorkOrderReleasePayload', () => {
  it('overlays the dynamic order number and signed-in user while preserving template fields', () => {
    const cfg = config({ bodyTemplate: '{"release":{"aufnr":"000000","ZUSER_ID":"STALE_USER","PLANT":"3750"},"other":"kept"}' });
    expect(buildWorkOrderReleasePayload(cfg, ' 230000000002 ', ' RELEASE_USER ')).toEqual({
      release: { aufnr: '230000000002', ZUSER_ID: 'RELEASE_USER', PLANT: '3750' },
      other: 'kept',
    });
  });

  it('matches release keys case-insensitively and reuses configured user-key casing', () => {
    const cfg = config({ bodyTemplate: '{"RELEASE":{"AUFNR":"","zuser_id":"STALE_USER"}}' });
    expect(buildWorkOrderReleasePayload(cfg, '42', 'RELEASE_USER')).toEqual({ RELEASE: { AUFNR: '42', zuser_id: 'RELEASE_USER' } });
  });

  it('adds ZUSER_ID inside release when the template does not contain it', () => {
    const cfg = config({ bodyTemplate: '{"release":{"aufnr":""}}' });
    expect(buildWorkOrderReleasePayload(cfg, '42', 'RELEASE_USER')).toEqual({ release: { aufnr: '42', ZUSER_ID: 'RELEASE_USER' } });
  });

  it('rejects a missing order number or a template without release.aufnr', () => {
    const cfg = config({ bodyTemplate: '{"release":{"aufnr":""}}' });
    expect(() => buildWorkOrderReleasePayload(cfg, ' ', 'RELEASE_USER')).toThrow('Select a Work Order');
    expect(() => buildWorkOrderReleasePayload(config({ bodyTemplate: '{"AUTO":{"EQUNR":""}}' }), '42', 'RELEASE_USER')).toThrow('release.aufnr');
  });
});

describe('releaseWorkOrder signed-in user attribution', () => {
  it('uses the current SAP user for each Release request', async () => {
    vi.mocked(callSapViaProxy).mockResolvedValue(releaseSuccess);
    await releaseWorkOrder('230000000002');
    localStorage.setItem('sap_session', JSON.stringify({ user: 'SECOND_USER' }));
    await releaseWorkOrder('230000000003');

    expect(callSapViaProxy).toHaveBeenNthCalledWith(1, releaseRequestConfig, {
      release: { aufnr: '230000000002', ZUSER_ID: 'RELEASE_USER', PLANT: '3750' },
    });
    expect(callSapViaProxy).toHaveBeenNthCalledWith(2, releaseRequestConfig, {
      release: { aufnr: '230000000003', ZUSER_ID: 'SECOND_USER', PLANT: '3750' },
    });
    expect(callSapViaProxy).toHaveBeenCalledTimes(2);
  });

  it.each([
    { name: 'missing', value: null },
    { name: 'blank', value: JSON.stringify({ user: '   ' }) },
    { name: 'malformed', value: 'not-json' },
    { name: 'non-string', value: JSON.stringify({ user: 42 }) },
  ])('blocks a $name SAP session before any settings or SAP request without a connection-user fallback', async ({ value }) => {
    localStorage.removeItem('sap_session');
    if (value !== null) localStorage.setItem('sap_session', value);
    await expect(releaseWorkOrder('230000000002')).rejects.toThrow('Sign in with your SAP account before releasing a Work Order.');
    expect(callSapViaProxy).not.toHaveBeenCalled();
    expect(fetchSapConfigs).not.toHaveBeenCalled();
    expect(fetchSapSystems).not.toHaveBeenCalled();
    expect(fetchMiddlewareSettings).not.toHaveBeenCalled();
  });
});

describe('getSapWorkOrderReleaseBusinessResult', () => {
  it('treats STATUS TRUE / NUMBER 200 as success with the verbatim MSGTXT', () => {
    const result = getSapWorkOrderReleaseBusinessResult(JSON.stringify([
      { MSGTXT: 'Order number 230000000002 Already released', NUMBER: '200', STATUS: 'TRUE', STATUS1: '' },
    ]));
    expect(result.success).toBe(true);
    expect(result.failed).toBe(false);
    expect(result.message).toBe('Order number 230000000002 Already released');
  });

  it('treats STATUS FALSE or a non-200 number as failure and keeps the SAP message', () => {
    const result = getSapWorkOrderReleaseBusinessResult([{ MSGTXT: 'Order 42 is locked', NUMBER: '500', STATUS: 'FALSE' }]);
    expect(result.success).toBe(false);
    expect(result.failed).toBe(true);
    expect(result.message).toBe('Order 42 is locked');
  });

  it('never invents success for an empty response', () => {
    const result = getSapWorkOrderReleaseBusinessResult('');
    expect(result.success).toBe(false);
    expect(result.message).toBe('');
  });

  it('unwraps a proxy envelope body', () => {
    const result = getSapWorkOrderReleaseBusinessResult({ body: JSON.stringify([{ MSGTXT: 'Released', NUMBER: '200', STATUS: 'TRUE' }]) });
    expect(result.success).toBe(true);
    expect(result.message).toBe('Released');
  });
});
