import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Save, X, Upload, MapPin, LocateFixed, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { callCreateFunctionalLocation, getCreateFunctionalLocationBusinessResult } from '@/lib/sapFunctionalLocationCreate';
import { callChangeFunctionalLocation, getSapFunctionalLocationChangeBusinessResult } from '@/lib/sapFunctionalLocationChange';
import {
  fetchFunctionalLocationsFromSap,
  formatSapFieldValue,
  getFunctionalLocationEquipmentColumns,
  getFunctionalLocationEquipmentFieldLabels,
  getFunctionalLocationFieldLabels,
  getSapFieldValue,
  isSapCheckboxField,
  isSapChecked,
} from '@/lib/sapFunctionalLocations';
import { fetchFunctionalLocation } from '@/lib/sapFunctionalLocationFetch';
import { fetchFunctionalLocationF4Options, type SapF4Option } from '@/lib/sapFunctionalLocationF4';
import { fetchSapConfigs, findActiveConfig, type SapApiConfig, type SapFieldMapping } from '@/lib/sapConfig';
import type { FunctionalLocation } from '@/types/sap';



const pick = (obj: Record<string, unknown>, keys: string[]): string => {
  for (const key of keys) {
    const value = obj?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') return String(value);
  }
  return '';
};

const toDateInput = (value: string) => {
  const clean = value.trim();
  if (/^\d{8}$/.test(clean)) return `${clean.slice(0, 4)}-${clean.slice(4, 6)}-${clean.slice(6, 8)}`;
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) return clean.slice(0, 10);
  return clean;
};


const isChangeFunctionalLocationConfig = (cfg: SapApiConfig & { description?: string }) => {
  const searchable = `${cfg.name || ''} ${cfg.endpointPath || ''} ${cfg.description || ''}`.toLowerCase().trim();
  const hasChangeIntent = /change|update|modify|edit/.test(searchable);
  const hasLocationIntent = /(functional|function|functinal)\s*locations?|floc|func\s*loc|funcloc/.test(searchable);
  return hasChangeIntent && hasLocationIntent;
};

const findChangeFunctionalLocationConfig = (configs: SapApiConfig[]) => {
  const matches = configs.filter(cfg =>
    cfg.status === 'Active'
    && ['POST', 'PUT', 'PATCH'].includes(String(cfg.method || '').toUpperCase())
    && isChangeFunctionalLocationConfig(cfg)
  );
  return matches.find(c => (c.username && c.password) || c.connectionModePassword) || matches[0];
};

const CreateFunctionalLocation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { locationId: routeLocationId } = useParams();
  const isEditMode = Boolean(routeLocationId);
  const passedLocation = (location.state as { location?: FunctionalLocation } | null)?.location;
  const decodedLocationId = useMemo(() => decodeURIComponent(routeLocationId || ''), [routeLocationId]);
  const [locationId, setLocationId] = useState('');
  const [objectType, setObjectType] = useState('');
  const [category, setCategory] = useState('');
  const [startFrom, setStartFrom] = useState('');
  const [costCenter, setCostCenter] = useState('');
  const [maintenancePlant, setMaintenancePlant] = useState('');
  const [planningPlant, setPlanningPlant] = useState('');
  const [locationAddressId, setLocationAddressId] = useState('');
  const [companyCode, setCompanyCode] = useState('');
  const [functionalLocationCategory, setFunctionalLocationCategory] = useState('');
  const [parentLocation, setParentLocation] = useState('');
  const [description, setDescription] = useState('');
  const [abcIndicator, setAbcIndicator] = useState('');
  const [sortField, setSortField] = useState('');
  const [positionInSuperior, setPositionInSuperior] = useState('');
  const [installationAllowed, setInstallationAllowed] = useState(false);
  const [equipmentInstalled, setEquipmentInstalled] = useState('');
  const [catalogProfile, setCatalogProfile] = useState('');
  const [acquisitionValue, setAcquisitionValue] = useState('');
  const [constructionYear, setConstructionYear] = useState('');
  const [plannerGroup, setPlannerGroup] = useState('');
  const [saving, setSaving] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [fetchAttempted, setFetchAttempted] = useState(false);
  const [fetchedLocation, setFetchedLocation] = useState<FunctionalLocation | null>(null);
  const [fetchedFields, setFetchedFields] = useState<SapFieldMapping[]>([]);
  const [fetchedColumns, setFetchedColumns] = useState<string[]>([]);
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [altitude, setAltitude] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [objectTypeOptions, setObjectTypeOptions] = useState<SapF4Option[]>([]);
  const [objectTypeOptionsLoading, setObjectTypeOptionsLoading] = useState(true);
  const [objectTypeOptionsError, setObjectTypeOptionsError] = useState('');
  const [planningPlantOptions, setPlanningPlantOptions] = useState<SapF4Option[]>([]);
  const [planningPlantOptionsLoading, setPlanningPlantOptionsLoading] = useState(true);
  const [planningPlantOptionsError, setPlanningPlantOptionsError] = useState('');
  const [maintenancePlantOptions, setMaintenancePlantOptions] = useState<SapF4Option[]>([]);
  const [maintenancePlantOptionsLoading, setMaintenancePlantOptionsLoading] = useState(true);
  const [maintenancePlantOptionsError, setMaintenancePlantOptionsError] = useState('');
  const [abcIndicatorOptions, setAbcIndicatorOptions] = useState<SapF4Option[]>([]);
  const [abcIndicatorOptionsLoading, setAbcIndicatorOptionsLoading] = useState(true);
  const [abcIndicatorOptionsError, setAbcIndicatorOptionsError] = useState('');
  const [functionalLocationCategoryOptions, setFunctionalLocationCategoryOptions] = useState<SapF4Option[]>([]);
  const [functionalLocationCategoryOptionsLoading, setFunctionalLocationCategoryOptionsLoading] = useState(true);
  const [functionalLocationCategoryOptionsError, setFunctionalLocationCategoryOptionsError] = useState('');
  const [companyCodeOptions, setCompanyCodeOptions] = useState<SapF4Option[]>([]);
  const [companyCodeOptionsLoading, setCompanyCodeOptionsLoading] = useState(true);
  const [companyCodeOptionsError, setCompanyCodeOptionsError] = useState('');
  const [costCenterOptions, setCostCenterOptions] = useState<SapF4Option[]>([]);
  const [costCenterOptionsLoading, setCostCenterOptionsLoading] = useState(true);
  const [costCenterOptionsError, setCostCenterOptionsError] = useState('');
  const [structureIndicatorOptions, setStructureIndicatorOptions] = useState<SapF4Option[]>([]);
  const [structureIndicatorOptionsLoading, setStructureIndicatorOptionsLoading] = useState(true);
  const [structureIndicatorOptionsError, setStructureIndicatorOptionsError] = useState('');
  const [catalogProfileOptions, setCatalogProfileOptions] = useState<SapF4Option[]>([]);
  const [catalogProfileOptionsLoading, setCatalogProfileOptionsLoading] = useState(true);
  const [catalogProfileOptionsError, setCatalogProfileOptionsError] = useState('');
  const [plannerGroupOptions, setPlannerGroupOptions] = useState<SapF4Option[]>([]);
  const [plannerGroupOptionsLoading, setPlannerGroupOptionsLoading] = useState(true);
  const [plannerGroupOptionsError, setPlannerGroupOptionsError] = useState('');
  const [workCenterOptions, setWorkCenterOptions] = useState<SapF4Option[]>([]);
  const [workCenterOptionsLoading, setWorkCenterOptionsLoading] = useState(true);
  const [workCenterOptionsError, setWorkCenterOptionsError] = useState('');

  const loadObjectTypeOptions = useCallback(async () => {
    setObjectTypeOptionsLoading(true);
    setObjectTypeOptionsError('');
    try {
      setObjectTypeOptions(await fetchFunctionalLocationF4Options('eqart'));
    } catch (error) {
      setObjectTypeOptionsError(error instanceof Error ? error.message : 'Unable to load EQART values');
    } finally {
      setObjectTypeOptionsLoading(false);
    }
  }, []);

  const loadPlanningPlantOptions = useCallback(async () => {
    setPlanningPlantOptionsLoading(true);
    setPlanningPlantOptionsError('');
    try {
      setPlanningPlantOptions(await fetchFunctionalLocationF4Options('iwerk'));
    } catch (error) {
      setPlanningPlantOptionsError(error instanceof Error ? error.message : 'Unable to load IWERK values');
    } finally {
      setPlanningPlantOptionsLoading(false);
    }
  }, []);

  const loadMaintenancePlantOptions = useCallback(async () => {
    setMaintenancePlantOptionsLoading(true);
    setMaintenancePlantOptionsError('');
    try {
      setMaintenancePlantOptions(await fetchFunctionalLocationF4Options('swerk'));
    } catch (error) {
      setMaintenancePlantOptionsError(error instanceof Error ? error.message : 'Unable to load SWERK values');
    } finally {
      setMaintenancePlantOptionsLoading(false);
    }
  }, []);

  const loadAbcIndicatorOptions = useCallback(async () => {
    setAbcIndicatorOptionsLoading(true);
    setAbcIndicatorOptionsError('');
    try {
      setAbcIndicatorOptions(await fetchFunctionalLocationF4Options('abckz'));
    } catch (error) {
      setAbcIndicatorOptionsError(error instanceof Error ? error.message : 'Unable to load ABCKZ values');
    } finally {
      setAbcIndicatorOptionsLoading(false);
    }
  }, []);

  const loadFunctionalLocationCategoryOptions = useCallback(async () => {
    setFunctionalLocationCategoryOptionsLoading(true);
    setFunctionalLocationCategoryOptionsError('');
    try {
      setFunctionalLocationCategoryOptions(await fetchFunctionalLocationF4Options('fltyp'));
    } catch (error) {
      setFunctionalLocationCategoryOptionsError(error instanceof Error ? error.message : 'Unable to load FLTYP values');
    } finally {
      setFunctionalLocationCategoryOptionsLoading(false);
    }
  }, []);

  const loadCompanyCodeOptions = useCallback(async () => {
    setCompanyCodeOptionsLoading(true);
    setCompanyCodeOptionsError('');
    try {
      setCompanyCodeOptions(await fetchFunctionalLocationF4Options('bukrs'));
    } catch (error) {
      setCompanyCodeOptionsError(error instanceof Error ? error.message : 'Unable to load BUKRS values');
    } finally {
      setCompanyCodeOptionsLoading(false);
    }
  }, []);

  const loadCostCenterOptions = useCallback(async () => {
    setCostCenterOptionsLoading(true);
    setCostCenterOptionsError('');
    try {
      setCostCenterOptions(await fetchFunctionalLocationF4Options('kostl'));
    } catch (error) {
      setCostCenterOptionsError(error instanceof Error ? error.message : 'Unable to load KOSTL values');
    } finally {
      setCostCenterOptionsLoading(false);
    }
  }, []);

  const loadStructureIndicatorOptions = useCallback(async () => {
    setStructureIndicatorOptionsLoading(true);
    setStructureIndicatorOptionsError('');
    try {
      setStructureIndicatorOptions(await fetchFunctionalLocationF4Options('tplkz'));
    } catch (error) {
      setStructureIndicatorOptionsError(error instanceof Error ? error.message : 'Unable to load TPLKZ values');
    } finally {
      setStructureIndicatorOptionsLoading(false);
    }
  }, []);

  const loadCatalogProfileOptions = useCallback(async () => {
    setCatalogProfileOptionsLoading(true);
    setCatalogProfileOptionsError('');
    try {
      setCatalogProfileOptions(await fetchFunctionalLocationF4Options('rbnr'));
    } catch (error) {
      setCatalogProfileOptionsError(error instanceof Error ? error.message : 'Unable to load RBNR values');
    } finally {
      setCatalogProfileOptionsLoading(false);
    }
  }, []);

  const loadPlannerGroupOptions = useCallback(async () => {
    setPlannerGroupOptionsLoading(true);
    setPlannerGroupOptionsError('');
    try {
      setPlannerGroupOptions(await fetchFunctionalLocationF4Options('ingrp'));
    } catch (error) {
      setPlannerGroupOptionsError(error instanceof Error ? error.message : 'Unable to load PLANGROUP values');
    } finally {
      setPlannerGroupOptionsLoading(false);
    }
  }, []);

  const loadWorkCenterOptions = useCallback(async () => {
    setWorkCenterOptionsLoading(true);
    setWorkCenterOptionsError('');
    try {
      setWorkCenterOptions(await fetchFunctionalLocationF4Options('arbpl'));
    } catch (error) {
      setWorkCenterOptionsError(error instanceof Error ? error.message : 'Unable to load LGWID values');
    } finally {
      setWorkCenterOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadObjectTypeOptions();
  }, [loadObjectTypeOptions]);

  useEffect(() => {
    loadPlanningPlantOptions();
  }, [loadPlanningPlantOptions]);

  useEffect(() => {
    loadMaintenancePlantOptions();
  }, [loadMaintenancePlantOptions]);

  useEffect(() => {
    loadAbcIndicatorOptions();
  }, [loadAbcIndicatorOptions]);

  useEffect(() => {
    loadFunctionalLocationCategoryOptions();
  }, [loadFunctionalLocationCategoryOptions]);

  useEffect(() => {
    loadCompanyCodeOptions();
  }, [loadCompanyCodeOptions]);

  useEffect(() => {
    loadCostCenterOptions();
  }, [loadCostCenterOptions]);

  useEffect(() => {
    loadStructureIndicatorOptions();
  }, [loadStructureIndicatorOptions]);

  useEffect(() => {
    loadCatalogProfileOptions();
  }, [loadCatalogProfileOptions]);

  useEffect(() => {
    loadPlannerGroupOptions();
  }, [loadPlannerGroupOptions]);

  useEffect(() => {
    loadWorkCenterOptions();
  }, [loadWorkCenterOptions]);

  const displayedObjectTypeOptions = useMemo(() => {
    if (!objectType || objectTypeOptions.some(option => option.value === objectType)) return objectTypeOptions;
    return [{ value: objectType, text: '' }, ...objectTypeOptions];
  }, [objectType, objectTypeOptions]);

  const displayedPlanningPlantOptions = useMemo(() => {
    if (!maintenancePlant || planningPlantOptions.some(option => option.value === maintenancePlant)) return planningPlantOptions;
    return [{ value: maintenancePlant, text: '' }, ...planningPlantOptions];
  }, [maintenancePlant, planningPlantOptions]);

  const displayedMaintenancePlantOptions = useMemo(() => {
    if (!planningPlant || maintenancePlantOptions.some(option => option.value === planningPlant)) return maintenancePlantOptions;
    return [{ value: planningPlant, text: '' }, ...maintenancePlantOptions];
  }, [planningPlant, maintenancePlantOptions]);

  const displayedAbcIndicatorOptions = useMemo(() => {
    if (!abcIndicator || abcIndicatorOptions.some(option => option.value === abcIndicator)) return abcIndicatorOptions;
    return [{ value: abcIndicator, text: '' }, ...abcIndicatorOptions];
  }, [abcIndicator, abcIndicatorOptions]);

  const displayedFunctionalLocationCategoryOptions = useMemo(() => {
    if (!functionalLocationCategory || functionalLocationCategoryOptions.some(option => option.value === functionalLocationCategory)) return functionalLocationCategoryOptions;
    return [{ value: functionalLocationCategory, text: '' }, ...functionalLocationCategoryOptions];
  }, [functionalLocationCategory, functionalLocationCategoryOptions]);

  const displayedCompanyCodeOptions = useMemo(() => {
    if (!companyCode || companyCodeOptions.some(option => option.value === companyCode)) return companyCodeOptions;
    return [{ value: companyCode, text: '' }, ...companyCodeOptions];
  }, [companyCode, companyCodeOptions]);

  const displayedCostCenterOptions = useMemo(() => {
    if (!costCenter || costCenterOptions.some(option => option.value === costCenter)) return costCenterOptions;
    return [{ value: costCenter, text: '' }, ...costCenterOptions];
  }, [costCenter, costCenterOptions]);

  const displayedStructureIndicatorOptions = useMemo(() => {
    if (!category || structureIndicatorOptions.some(option => option.value === category)) return structureIndicatorOptions;
    return [{ value: category, text: '' }, ...structureIndicatorOptions];
  }, [category, structureIndicatorOptions]);

  const displayedCatalogProfileOptions = useMemo(() => {
    if (!catalogProfile || catalogProfileOptions.some(option => option.value === catalogProfile)) return catalogProfileOptions;
    return [{ value: catalogProfile, text: '' }, ...catalogProfileOptions];
  }, [catalogProfile, catalogProfileOptions]);

  const displayedPlannerGroupOptions = useMemo(() => {
    if (!plannerGroup || plannerGroupOptions.some(option => option.value === plannerGroup)) return plannerGroupOptions;
    return [{ value: plannerGroup, text: '' }, ...plannerGroupOptions];
  }, [plannerGroup, plannerGroupOptions]);

  const displayedWorkCenterOptions = useMemo(() => {
    if (!locationAddressId || workCenterOptions.some(option => option.value === locationAddressId)) return workCenterOptions;
    return [{ value: locationAddressId, text: '' }, ...workCenterOptions];
  }, [locationAddressId, workCenterOptions]);

  const formatSapDate = (value: string) => value.replace(/-/g, '');

  const applyLocationToForm = (item: Partial<FunctionalLocation> | Record<string, unknown>) => {
    const source = item as Record<string, unknown>;
    setLocationId(pick(source, ['LocationId', 'FunctionalLocation', 'FUNCLOC', 'TPLNR']) || decodedLocationId);
    setObjectType(pick(source, ['ObjectType', 'TechnicalObjectType', 'EQART']));
    setCategory(pick(source, ['StructureIndicator', 'TPLKZ']));
    setStartFrom(toDateInput(pick(source, ['StartFrom', 'ValidFromDate', 'START_FROM', 'DATAB'])));
    setCostCenter(pick(source, ['CostCenter', 'KOSTL']));
    setMaintenancePlant(pick(source, ['MaintenancePlant', 'MaintenancePlanningPlant', 'IWERK']));
    setPlanningPlant(pick(source, ['PlanningPlant', 'SWERK']));
    setLocationAddressId(pick(source, ['LocationAddressId', 'LGWID']));
    setCompanyCode(pick(source, ['CompanyCode', 'BUKRS']));
    setFunctionalLocationCategory(pick(source, ['Category', 'FunctionalLocationCategory', 'FLTYP']));
    setParentLocation(pick(source, ['ParentLocation', 'SuperiorFunctionalLocation', 'ParentFunctionalLocation', 'TPLMA']));
    setDescription(pick(source, ['Description', 'FunctionalLocationName', 'KTX01', 'PLTXT', 'Txtmi']));
    setAbcIndicator(pick(source, ['ABCIndicator', 'ABCINDIC', 'ABCKZ']));
    setSortField(pick(source, ['SortField', 'SORTFIELD', 'EQFNR']));
    setPositionInSuperior(pick(source, ['PositionInSuperior', 'POSNR']));
    setInstallationAllowed(['X', 'TRUE', 'YES', '1'].includes(pick(source, ['InstallationAllowed', 'EQINSTALL', 'IEQUI']).toUpperCase()));
    setEquipmentInstalled(pick(source, ['EquipmentInstalled', 'EQUIPMENT', 'EQUNR']));
    setCatalogProfile(pick(source, ['CatalogProfile', 'CATPROFILE', 'RBNR']));
    setAcquisitionValue(pick(source, ['AcquisitionValue', 'ACQUISVAL', 'ANSWT']));
    setConstructionYear(pick(source, ['ConstructionYear', 'CONSTYEAR', 'BAUJJ']));
    setPlannerGroup(pick(source, ['PlannerGroup', 'PLANGROUP', 'INGRP']));
    setLatitude(pick(source, ['Latitude']));
    setLongitude(pick(source, ['Longitude']));
    setAltitude(pick(source, ['Altitude']));
  };

  const handleFetchLocation = async () => {
    if (!locationId.trim() || !category.trim()) {
      toast.error('Functional Location Label and Structure Indicator are required to fetch');
      return;
    }
    setFetching(true);
    setFetchAttempted(true);
    try {
      const result = await fetchFunctionalLocation({ TPLNR: locationId.trim(), TPLKZ: category.trim() });
      setFetchedLocation(result.location);
      setFetchedFields(result.fields);
      setFetchedColumns(result.columns);
      applyLocationToForm(result.location);
      toast.success(`Loaded Functional Location ${result.location.LocationId || locationId} from SAP`);
    } catch (error) {
      setFetchedLocation(null);
      setFetchedFields([]);
      setFetchedColumns([]);
      toast.error(error instanceof Error ? error.message : 'Failed to fetch Functional Location from SAP');
    } finally {
      setFetching(false);
    }
  };

  const handleLocationKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    void handleFetchLocation();
  };

  const fetchedLabels = useMemo(
    () => getFunctionalLocationFieldLabels(fetchedColumns, fetchedFields),
    [fetchedColumns, fetchedFields],
  );
  const equipmentColumns = useMemo(
    () => fetchedLocation ? getFunctionalLocationEquipmentColumns([fetchedLocation]) : [],
    [fetchedLocation],
  );
  const equipmentLabels = useMemo(
    () => getFunctionalLocationEquipmentFieldLabels(equipmentColumns, fetchedFields),
    [equipmentColumns, fetchedFields],
  );

  useEffect(() => {
    if (!isEditMode) return;
    if (passedLocation) applyLocationToForm(passedLocation);

    const loadLocation = async () => {
      try {
        const sapLocations = await fetchFunctionalLocationsFromSap();
        const current = sapLocations.find(fl => fl.LocationId === decodedLocationId);
        if (current) applyLocationToForm(current);
      } catch (error) {
        console.warn('Functional location live load failed, using selected row data:', error);
        if (!passedLocation) applyLocationToForm({ LocationId: decodedLocationId });
      }
    };

    loadLocation();
  }, [isEditMode, passedLocation, decodedLocationId]);

  const handleSave = async () => {
    if (!locationId.trim() || !description.trim()) {
      toast.error('Location ID and Description are required');
      return;
    }
    setSaving(true);
    try {
      const configs = await fetchSapConfigs();
      const config = isEditMode
        ? findChangeFunctionalLocationConfig(configs)
        : findActiveConfig('Create Functional Location', 'POST')
        || findActiveConfig('functional location', 'POST')
        || findActiveConfig('FunctionalLocation', 'POST');
      if (!config) {
        toast.error(isEditMode
          ? 'No active Change Functional Location API found. In API Settings, keep the PUT API Active and name it with Change/Update + Functional Location.'
          : 'No active Create Functional Location API configured in API Settings');
        return;
      }
      const payload = isEditMode
        ? {
            CHANGE: {
              TPLNR: locationId,
              EQART: objectType,
              START_FROM: formatSapDate(startFrom),
              IWERK: maintenancePlant,
              KTX01: description,
              SWERK: planningPlant,
              STORT: '',
              BEBER: '',
              LGWID: locationAddressId,
              KOSTL: costCenter,
              BUKRS: companyCode,
              TPLKZ: category,
              FLTYP: functionalLocationCategory,
              TPLMA: parentLocation,
              ACQUISVAL: acquisitionValue,
              CURRENCY: '',
              CONSTYEAR: constructionYear,
              CONSTMONTH: '',
              ABCINDIC: abcIndicator,
              SORTFIELD: sortField,
              PLANGROUP: plannerGroup,
              CATPROFILE: catalogProfile,
              READ_CRNAM: '',
              READ_CRDAT: '',
              POSNR: positionInSuperior,
              EQINSTALL: installationAllowed ? 'X' : '',
              EQUIPMENT: equipmentInstalled,
            },
          }
        : {
            TPLNR: locationId,
            EQART: objectType,
            START_FROM: formatSapDate(startFrom),
            IWERK: maintenancePlant,
            KTX01: description,
            SWERK: planningPlant,
            STORT: '',
            BEBER: '',
            LGWID: locationAddressId,
            KOSTL: costCenter,
            BUKRS: companyCode,
            TPLKZ: category,
            FLTYP: functionalLocationCategory,
            TPLMA: parentLocation,
            ACQUISVAL: acquisitionValue,
            CURRENCY: '',
            CONSTYEAR: constructionYear,
            CONSTMONTH: '',
            ABCINDIC: abcIndicator,
            SORTFIELD: sortField,
            PLANGROUP: plannerGroup,
            CATPROFILE: catalogProfile,
            READ_CRNAM: '',
            READ_CRDAT: '',
            POSNR: positionInSuperior,
            EQINSTALL: installationAllowed ? 'X' : '',
            EQUIPMENT: equipmentInstalled,
          };
      const result = isEditMode
        ? await callChangeFunctionalLocation(config, payload)
        : await callCreateFunctionalLocation(config, payload);
      const business = isEditMode
        ? getSapFunctionalLocationChangeBusinessResult(result.body)
        : getCreateFunctionalLocationBusinessResult(result.body);

      const ok = result.status >= 200 && result.status < 300 && !business.failed;


      if (ok) {
        toast.success(business.message || `Functional Location ${locationId} ${isEditMode ? 'updated' : 'created'} successfully`);
      } else {
        toast.error(business.message || `${isEditMode ? 'Update' : 'Create'} failed — ${result.status}`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : `${isEditMode ? 'Change' : 'Create'} Functional Location failed`;
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const fetchCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        if (position.coords.altitude !== null) {
          setAltitude(position.coords.altitude.toFixed(2));
        }
        setGeoLoading(false);
        toast.success('GPS coordinates captured');
      },
      (error) => {
        setGeoLoading(false);
        toast.error(`Location error: ${error.message}`);
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title={isEditMode ? 'Change Functional Location' : 'Create Functional Location'} description={isEditMode ? 'Update functional location master data in SAP' : 'Add a new location to the hierarchy'}>
        <Button onClick={handleSave} disabled={saving} className="gradient-primary border-0 text-white">{saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />} Save</Button>
        <Button variant="outline" onClick={() => navigate('/functional-locations')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>



      <Card className="glass-card"><CardHeader><CardTitle className="text-base">Location Details</CardTitle></CardHeader><CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Functional Location Label (TPLNR)</Label><Input placeholder="SIPL-1231" value={locationId} onChange={e => setLocationId(e.target.value)} onKeyDown={handleLocationKeyDown} disabled={isEditMode || fetching} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Description (KTX01)</Label><Input placeholder="Description of technical object" value={description} onChange={e => setDescription(e.target.value)} /></div>
          <div className="space-y-1.5">
            <Label className="text-xs">Structure Indicator (TPLKZ)</Label>
            <Select value={category} onValueChange={setCategory} disabled={structureIndicatorOptionsLoading}>
              <SelectTrigger>
                <SelectValue placeholder={structureIndicatorOptionsLoading ? 'Loading values...' : 'Select structure indicator'} />
              </SelectTrigger>
              <SelectContent>
                {displayedStructureIndicatorOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.text ? `${option.value} - ${option.text}` : option.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {structureIndicatorOptionsError && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-destructive">{structureIndicatorOptionsError}</p>
                <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadStructureIndicatorOptions}>
                  Retry
                </Button>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Functional Location Category (FLTYP)</Label>
            <Select value={functionalLocationCategory} onValueChange={setFunctionalLocationCategory} disabled={functionalLocationCategoryOptionsLoading}>
              <SelectTrigger>
                <SelectValue placeholder={functionalLocationCategoryOptionsLoading ? 'Loading values...' : 'Select functional location category'} />
              </SelectTrigger>
              <SelectContent>
                {displayedFunctionalLocationCategoryOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.text ? `${option.value} - ${option.text}` : option.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {functionalLocationCategoryOptionsError && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-destructive">{functionalLocationCategoryOptionsError}</p>
                <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadFunctionalLocationCategoryOptions}>
                  Retry
                </Button>
              </div>
            )}
          </div>
          <div className="space-y-1.5"><Label className="text-xs">Start-up Date (START_FROM)</Label><Input type="date" value={startFrom} onChange={e => setStartFrom(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Acquisition Value (ACQUISVAL)</Label><Input placeholder="0.00" value={acquisitionValue} onChange={e => setAcquisitionValue(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Year of Construction (CONSTYEAR)</Label><Input placeholder="2026" value={constructionYear} onChange={e => setConstructionYear(e.target.value)} /></div>
          <div className="space-y-1.5">
            <Label className="text-xs">Maintenance Plant (SWERK)</Label>
            <Select value={planningPlant} onValueChange={setPlanningPlant} disabled={maintenancePlantOptionsLoading}>
              <SelectTrigger>
                <SelectValue placeholder={maintenancePlantOptionsLoading ? 'Loading values...' : 'Select maintenance plant'} />
              </SelectTrigger>
              <SelectContent>
                {displayedMaintenancePlantOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.text ? `${option.value} - ${option.text}` : option.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {maintenancePlantOptionsError && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-destructive">{maintenancePlantOptionsError}</p>
                <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadMaintenancePlantOptions}>
                  Retry
                </Button>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">ABC Indicator (ABCKZ)</Label>
            <Select value={abcIndicator} onValueChange={setAbcIndicator} disabled={abcIndicatorOptionsLoading}>
              <SelectTrigger>
                <SelectValue placeholder={abcIndicatorOptionsLoading ? 'Loading values...' : 'Select ABC indicator'} />
              </SelectTrigger>
              <SelectContent>
                {displayedAbcIndicatorOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.text ? `${option.value} - ${option.text}` : option.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {abcIndicatorOptionsError && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-destructive">{abcIndicatorOptionsError}</p>
                <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadAbcIndicatorOptions}>
                  Retry
                </Button>
              </div>
            )}
          </div>
          <div className="space-y-1.5"><Label className="text-xs">Sort Field (EQFNR)</Label><Input placeholder="Sort field" value={sortField} onChange={e => setSortField(e.target.value)} /></div>
          <div className="space-y-1.5">
            <Label className="text-xs">Company Code (BUKRS)</Label>
            <Select value={companyCode} onValueChange={setCompanyCode} disabled={companyCodeOptionsLoading}>
              <SelectTrigger>
                <SelectValue placeholder={companyCodeOptionsLoading ? 'Loading values...' : 'Select company code'} />
              </SelectTrigger>
              <SelectContent>
                {displayedCompanyCodeOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.text ? `${option.value} - ${option.text}` : option.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {companyCodeOptionsError && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-destructive">{companyCodeOptionsError}</p>
                <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadCompanyCodeOptions}>
                  Retry
                </Button>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Cost Center (KOSTL)</Label>
            <Select value={costCenter} onValueChange={setCostCenter} disabled={costCenterOptionsLoading}>
              <SelectTrigger>
                <SelectValue placeholder={costCenterOptionsLoading ? 'Loading values...' : 'Select cost center'} />
              </SelectTrigger>
              <SelectContent>
                {displayedCostCenterOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.text ? `${option.value} - ${option.text}` : option.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {costCenterOptionsError && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-destructive">{costCenterOptionsError}</p>
                <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadCostCenterOptions}>
                  Retry
                </Button>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Maintenance Planning Plant (IWERK)</Label>
            <Select value={maintenancePlant} onValueChange={setMaintenancePlant} disabled={planningPlantOptionsLoading}>
              <SelectTrigger>
                <SelectValue placeholder={planningPlantOptionsLoading ? 'Loading values...' : 'Select planning plant'} />
              </SelectTrigger>
              <SelectContent>
                {displayedPlanningPlantOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.text ? `${option.value} - ${option.text}` : option.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {planningPlantOptionsError && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-destructive">{planningPlantOptionsError}</p>
                <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadPlanningPlantOptions}>
                  Retry
                </Button>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Planner Group (PLANGROUP)</Label>
            <Select value={plannerGroup || undefined} onValueChange={setPlannerGroup} disabled={plannerGroupOptionsLoading}>
              <SelectTrigger>
                <SelectValue placeholder={plannerGroupOptionsLoading ? 'Loading values...' : 'Select planner group'} />
              </SelectTrigger>
              <SelectContent>
                {displayedPlannerGroupOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.text ? `${option.value} - ${option.text}` : option.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {plannerGroupOptionsError && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-destructive">{plannerGroupOptionsError}</p>
                <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadPlannerGroupOptions}>
                  Retry
                </Button>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Work Center (LGWID)</Label>
            <Select value={locationAddressId || undefined} onValueChange={setLocationAddressId} disabled={workCenterOptionsLoading}>
              <SelectTrigger>
                <SelectValue placeholder={workCenterOptionsLoading ? 'Loading values...' : 'Select work center'} />
              </SelectTrigger>
              <SelectContent>
                {displayedWorkCenterOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.text ? `${option.value} - ${option.text}` : option.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {workCenterOptionsError && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-destructive">{workCenterOptionsError}</p>
                <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadWorkCenterOptions}>
                  Retry
                </Button>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Type of Technical Object (EQART)</Label>
            <Select value={objectType} onValueChange={setObjectType} disabled={objectTypeOptionsLoading}>
              <SelectTrigger>
                <SelectValue placeholder={objectTypeOptionsLoading ? 'Loading values...' : 'Select object type'} />
              </SelectTrigger>
              <SelectContent>
                {displayedObjectTypeOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.text ? `${option.value} - ${option.text}` : option.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {objectTypeOptionsError && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-destructive">{objectTypeOptionsError}</p>
                <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadObjectTypeOptions}>
                  Retry
                </Button>
              </div>
            )}
          </div>
          <div className="space-y-1.5"><Label className="text-xs">Superior Functional Location (TPLMA)</Label><Input placeholder="Parent location" value={parentLocation} onChange={e => setParentLocation(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Position in Superior FL (POSNR)</Label><Input placeholder="0010" value={positionInSuperior} onChange={e => setPositionInSuperior(e.target.value)} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Installation Allowed (IEQUI)</Label>
            <div className="flex items-center gap-2 h-10 px-3 border rounded-md">
              <Checkbox id="installation-allowed" checked={installationAllowed} onCheckedChange={value => setInstallationAllowed(value === true)} />
              <Label htmlFor="installation-allowed" className="text-xs font-normal text-muted-foreground cursor-pointer">Equipment installation permitted</Label>
            </div>
          </div>
          <div className="space-y-1.5"><Label className="text-xs">Equipment Installed (EQUNR)</Label><Input placeholder="Equipment number" value={equipmentInstalled} onChange={e => setEquipmentInstalled(e.target.value)} /></div>
          <div className="space-y-1.5">
            <Label className="text-xs">Catalog Profile (RBNR)</Label>
            <Select value={catalogProfile || undefined} onValueChange={setCatalogProfile} disabled={catalogProfileOptionsLoading}>
              <SelectTrigger>
                <SelectValue placeholder={catalogProfileOptionsLoading ? 'Loading values...' : 'Select catalog profile'} />
              </SelectTrigger>
              <SelectContent>
                {displayedCatalogProfileOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.text ? `${option.value} - ${option.text}` : option.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {catalogProfileOptionsError && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-destructive">{catalogProfileOptionsError}</p>
                <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadCatalogProfileOptions}>
                  Retry
                </Button>
              </div>
            )}
          </div>
          <div className="space-y-1.5"><Label className="text-xs">File Attachment</Label>
            <div className="flex items-center gap-2 p-3 border border-dashed rounded-lg text-muted-foreground"><Upload className="h-4 w-4" /><span className="text-xs">Upload files</span></div>
          </div>
        </div>
      </CardContent></Card>

      {fetchAttempted && (
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-base">SAP Functional Location Data</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {fetching ? (
              <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Fetching from SAP...</div>
            ) : fetchedLocation ? (
              <>
                <div className="overflow-x-auto rounded border border-border">
                  <Table className="min-w-max">
                    <TableHeader className="bg-muted/70"><TableRow>{fetchedColumns.map(column => <TableHead key={column} className="whitespace-nowrap px-2 text-[10px] uppercase">{fetchedLabels[column]}</TableHead>)}</TableRow></TableHeader>
                    <TableBody><TableRow>{fetchedColumns.map(column => <TableCell key={column} className="whitespace-nowrap px-2 py-2 text-xs">{formatSapFieldValue(getSapFieldValue(fetchedLocation.SapFields, column))}</TableCell>)}</TableRow></TableBody>
                  </Table>
                </div>
                <section className="overflow-hidden rounded border border-border bg-card">
                  <div className="border-b border-border bg-secondary px-3 py-2"><h3 className="text-xs font-semibold text-secondary-foreground">Equipment</h3></div>
                  <div className="overflow-x-auto">
                    {equipmentColumns.length > 0 ? (
                      <Table className="min-w-[680px] table-fixed">
                        <TableHeader className="bg-muted/70"><TableRow className="hover:bg-transparent">{equipmentColumns.map(column => <TableHead key={column} className={column.toUpperCase() === 'POS' ? 'w-14 px-2 text-left text-[11px] font-semibold normal-case' : 'min-w-32 px-2 text-left text-[11px] font-semibold normal-case'}>{equipmentLabels[column]}</TableHead>)}</TableRow></TableHeader>
                        <TableBody>{(fetchedLocation.EquipmentRows ?? []).map((row, rowIndex) => <TableRow key={`fetched-equipment-${rowIndex}`} className="h-8 hover:bg-muted/40">{equipmentColumns.map(column => {
                          const value = getSapFieldValue(row, column);
                          const shown = ['POS', 'POSITION'].includes(column.toUpperCase()) && !formatSapFieldValue(value) ? rowIndex + 1 : value;
                          return <TableCell key={column} className="truncate border-r border-border/70 px-2 py-1.5 text-left text-xs last:border-r-0">{isSapCheckboxField(column) ? <Checkbox checked={isSapChecked(value)} disabled aria-label={`${equipmentLabels[column]} row ${rowIndex + 1}`} className="mx-auto disabled:cursor-default disabled:opacity-100" /> : formatSapFieldValue(shown)}</TableCell>;
                        })}</TableRow>)}</TableBody>
                      </Table>
                    ) : (
                      <p className="px-3 py-6 text-center text-xs text-muted-foreground">SAP returned no equipment for this Functional Location.</p>
                    )}
                  </div>
                </section>
              </>
            ) : null}
          </CardContent>
        </Card>
      )}

      {/* Geo Location */}
      <Card className="glass-card">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" /> Geo Location
            </CardTitle>
            <Button variant="outline" size="sm" className="text-xs" onClick={fetchCurrentLocation} disabled={geoLoading}>
              <LocateFixed className={`h-3.5 w-3.5 mr-1 ${geoLoading ? 'animate-spin' : ''}`} />
              {geoLoading ? 'Detecting...' : 'Use Current Location'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Latitude</Label>
              <Input placeholder="e.g. 25.276987" value={latitude} onChange={e => setLatitude(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Longitude</Label>
              <Input placeholder="e.g. 55.296249" value={longitude} onChange={e => setLongitude(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Altitude (m)</Label>
              <Input placeholder="e.g. 12.50" value={altitude} onChange={e => setAltitude(e.target.value)} />
            </div>
          </div>
          {latitude && longitude && (
            <div className="mt-4 p-3 rounded-lg bg-muted/50 border border-border">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Map Preview</p>
              <a
                href={`https://www.google.com/maps?q=${latitude},${longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                <MapPin className="h-3 w-3" />
                Open in Google Maps ({latitude}, {longitude})
              </a>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
export default CreateFunctionalLocation;
