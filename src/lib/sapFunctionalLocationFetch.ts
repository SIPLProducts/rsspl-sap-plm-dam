import {
  buildCreateFunctionalLocationPayload,
} from '@/lib/sapFunctionalLocationCreate';
import {
  getCreatePayloadLocationColumns,
  normalizeFunctionalLocationRows,
} from '@/lib/sapFunctionalLocations';
import {
  callSapViaProxy,
  fetchMiddlewareSettings,
  fetchSapConfigs,
  fetchSapSystems,
  findActiveConfig,
  type SapApiConfig,
  type SapFieldMapping,
} from '@/lib/sapConfig';
import type { FunctionalLocation } from '@/types/sap';

export const buildFunctionalLocationFetchPayload = (
  config: Pick<SapApiConfig, 'bodyTemplate' | 'bodyRootKey'>,
  values: { TPLNR: string; TPLKZ: string },
) => buildCreateFunctionalLocationPayload(config, {
  ACTION: 'FETCH',
  TPLNR: values.TPLNR,
  TPLKZ: values.TPLKZ,
});

const findFetchConfig = (): SapApiConfig | undefined =>
  findActiveConfig('Create Functional Location', 'POST')
  || findActiveConfig('functional location', 'POST')
  || findActiveConfig('FunctionalLocation', 'POST');

export const fetchFunctionalLocation = async (
  values: { TPLNR: string; TPLKZ: string },
): Promise<{
  location: FunctionalLocation;
  fields: SapFieldMapping[];
  columns: string[];
}> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = findFetchConfig();
  if (!config) throw new Error('No active Functional Location POST API configured in API Settings');

  const result = await callSapViaProxy(
    { ...config, method: 'POST' },
    buildFunctionalLocationFetchPayload(config, values),
  );
  if (result.status < 200 || result.status >= 300) {
    throw new Error(result.body || `Fetch Functional Location failed — ${result.status}`);
  }

  const locations = normalizeFunctionalLocationRows(result.body);
  const location = locations[0];
  if (!location) throw new Error('SAP returned no Functional Location data');

  return {
    location,
    fields: config.fields ?? [],
    columns: getCreatePayloadLocationColumns(config, [location]),
  };
};