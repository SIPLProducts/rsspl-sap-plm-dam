import type { WorkOrderConfiguredField } from '@/lib/sapWorkOrderCreate';

// Presentation buckets only: SAP keys, field bindings and request values remain unchanged.
export const workOrderTabs = [
  { key: 'header', label: 'General Information' },
  { key: 'operations', label: 'Operations' },
  { key: 'components', label: 'Components' },
  { key: 'costs', label: 'Costs' },
  { key: 'partner', label: 'Partner' },
  { key: 'objects', label: 'Objects' },
  { key: 'additional', label: 'Additional Data' },
  { key: 'planning', label: 'Planning' },
  { key: 'control', label: 'Control' },
] as const;

export function workOrderFieldGroup(field: WorkOrderConfiguredField): string {
  const key = field.key.toUpperCase();
  if (['AUFNR', 'NUMBER', 'AUART', 'KTEXT', 'TEXT'].includes(key)) return 'central';
  if (['BUKRS', 'KOKRS', 'KOSTV', 'PRCTR', 'CLAS', 'PSPEL', 'PROJN'].includes(key)) return 'organization';
  if (['SWERK', 'STORT', 'MSGRP', 'BEBER', 'GEWRK', 'ABCKZ', 'EQFNR'].includes(key)) return 'location';
  if (['KOSTL', 'ANLNR', 'ANLUN', 'GSBER'].includes(key)) return 'account';
  if (['WARPL', 'WAPOS', 'ABNUM', 'PLNTY', 'PLNNR', 'PLNAL'].includes(key)) return 'maintenance';
  if (['ERNAM', 'ERDAT', 'AENAM', 'AEDAT', 'KALSM', 'ZSCHL', 'STSMA', 'AUTYP', 'AUFKT', 'IPHAS', 'PLKNZ', 'KLVARP', 'KLVARI', 'ABGSL', 'OP_INCR', 'ARTPR', 'MAINT_PROFILE', 'EXT_PROFILE', 'MAT_PROFILE', 'RSORD'].includes(key)) return 'control';
  if (['TPLNR', 'EQUNR', 'EQUIPMET', 'FUNCT_LOC', 'ASSEMBLY', 'BAUTL'].includes(key)) return 'reference';
  if (['IWERK', 'INGPR', 'VAPLZ', 'ILART', 'VAWRK', 'PLNGRP', 'MWRK_CENT', 'PLANT', 'QMNUM', 'PERNR'].includes(key)) return 'responsibility';
  if (['PRIOK', 'REVNR', 'GSTRP', 'GLTRP', 'GSUZP', 'GLUZP'].includes(key) || /date/i.test(field.dataType)) return 'dates';
  if (['WAERS', 'USER4', 'ESTIMATED_COSTS', 'ESTCOST', 'COSTS'].includes(key) || /cost|estimat/i.test(key)) return 'costs';
  if (['PARVW', 'PARNR', 'PARTNER', 'PARTNERS'].includes(key) || /^partner/i.test(key)) return 'partner';
  if (['OBJECTS', 'OBJK', 'SERNR', 'MATNR', 'OBJECT_LIST'].includes(key)) return 'objects';
  if (['MSAUS', 'AUSVN', 'AUSBS', 'AUZTV', 'AUZTB', 'AUSZT', 'MAUEH', 'BREAKDOWN', 'STRMLFNDATE', 'STRMLFNTIME', 'ENDMLFNDATE', 'ENDMLFNTIME', 'DOWNTIME'].includes(key)) return 'malfunction';
  return 'other';
}

export const workOrderGroups = [
  { key: 'responsibility', title: 'Person responsible', tab: 'header' },
  { key: 'dates', title: 'Dates', tab: 'header' },
  { key: 'reference', title: 'Reference Object', tab: 'header' },
  { key: 'malfunction', title: 'Malfnctn data', tab: 'header' },
  { key: 'other', title: 'Additional Header Data', tab: 'header' },
  { key: 'costs', title: 'Costs', tab: 'costs' },
  { key: 'partner', title: 'Partner', tab: 'partner' },
  { key: 'objects', title: 'Object list', tab: 'objects' },
  { key: 'organization', title: 'Organization', tab: 'additional' },
  { key: 'location', title: 'Location data', tab: 'location' },
  { key: 'account', title: 'Account assignment', tab: 'location' },
  { key: 'maintenance', title: 'Maintenance planning', tab: 'planning' },
  { key: 'control', title: 'Administrative data', tab: 'control' },
] as const;
// SAP screen layout catalog (presentation only). Aliases locate configured fields or live values;
// they are never used as request keys.
export interface WorkOrderSapSlot { label: string; aliases: string[]; textAliases?: string[]; pairAliases?: string[]; inline?: { label: string; aliases: string[]; size?: 'xs' | 'sm' | 'md' | 'lg' }; kind?: 'checkbox' | 'radio' | 'select'; options?: { value: string; label: string }[]; size?: 'xs' | 'sm' | 'md' | 'lg' }
export interface WorkOrderSapSection { key: string; tab: string; title: string; slots: WorkOrderSapSlot[]; cols?: 2 | 3; subTab?: string; layout?: 'sap-rows'; rowCols?: 2 }
const s = (label: string, ...aliases: string[]): WorkOrderSapSlot => ({ label, aliases });
export const workOrderAbcIndicatorOptions = [
  { value: '1', label: '1 - High' },
  { value: '2', label: '2 - Medium' },
  { value: '3', label: '3 - Low' },
  { value: 'A', label: 'A - High Critical' },
  { value: 'B', label: 'B - Medium Critical' },
  { value: 'C', label: 'C - Low Critical' },
];
// Fetch-only aliases: keep configured write keys and Create presentation separate.
export const workOrderFetchDisplayFields: Record<string, { key: string; label: string }> = {
  ABCKZ: { key: 'ABCINDIC', label: 'ABC Indicator' },
  EQFNR: { key: 'SORTFIELD', label: 'Sort Field' },
  AUTYP: { key: 'CATEGORY_IND', label: 'Category Ind' },
  MAINT_PROFILE: { key: 'PROFWOC', label: 'Maint. Profile' },
  EXT_PROFILE: { key: 'PROFEXT', label: 'Extern. Profile' },
  MAT_PROFILE: { key: 'PROFMAT', label: 'Mat. Profile' },
};

export function workOrderFetchDisplayValue(response: Record<string, unknown>, aliases: string[]): string {
  const mapping = workOrderFetchDisplayFields[aliases[0]];
  const candidates = aliases[0] === 'ABCKZ' ? ['ABCINDIC', 'ABCIND', ...aliases] : mapping ? [mapping.key, ...aliases] : aliases;
  for (const alias of candidates) {
    const key = Object.keys(response).find(key => key.toUpperCase() === alias.toUpperCase());
    if (key !== undefined) {
      const value = response[key];
      return value == null || typeof value === 'object' ? '' : String(value);
    }
  }
  return '';
}
export const workOrderSapSections: WorkOrderSapSection[] = [
  { key: 'sap-reference', tab: 'header', title: 'Technical Object', cols: 2, slots: [s('Functional Location', 'TPLNR', 'FUNCT_LOC'), s('Functional Location Description', 'PLTXT', 'TPLNR_DESCRIPTION'), s('Equipment', 'EQUNR', 'EQUIPMET'), s('Equipment Description', 'EQKTX', 'EQUNR_DESCRIPTION')] },
  { key: 'sap-person', tab: 'header', title: 'Person responsible', cols: 2, slots: [s('Planner Group', 'INGPR', 'INGRP', 'PLNGRP'), s('Planning Plant', 'IWERK'), s('Main Work Center', 'VAPLZ', 'GEWRK', 'MWRK_CENT'), s('Maintenance Plant', 'SWERK'), s('Person Responsible', 'VERAN', 'PERNR'), s('Notification Number', 'QMNUM'), s('Maintenance Activity Type', 'ILART')] },
  { key: 'sap-dates', tab: 'header', title: 'Dates', cols: 2, slots: [s('Basic Start Date', 'GSTRP'), s('Basic Finish Date', 'GLTRP'), s('Priority', 'PRIOK'), s('Revision', 'REVNR')] },
  { key: 'sap-malfunction', tab: 'header', title: 'Malfnctn data', subTab: 'malfunction', cols: 3, slots: [s('Malf.Start', 'AUSVN', 'STRMLFNDATE'), s('Time', 'AUZTV', 'STRMLFNTIME'), s('Breakdown', 'MSAUS', 'BREAKDOWN'), s('MalfEnd', 'AUSBS', 'ENDMLFNDATE'), s('Time', 'AUZTB', 'ENDMLFNTIME'), s('Breakdown dur.', 'AUSZT', 'DOWNTIME'), s('Unit', 'MAUEH', 'UNIT')] },
  { key: 'sap-damage', tab: 'header', title: 'Damage', subTab: 'damage', cols: 2, slots: [s('Damage group', 'FEGRP', 'D_CODEGRP'), s('Damage code', 'FECOD', 'D_CODE'), s('Text', 'FETXT', 'DCODE_DESCRIPTION'), s('Cause group', 'URGRP', 'CAUSE_CODEGRP'), s('Cause code', 'URCOD', 'CAUSE_CODE'), s('Cause text', 'URTXT', 'CAUSE_DESCRIPTION')] },
  { key: 'sap-notif-dates', tab: 'header', title: 'Notif. dates', subTab: 'notif-dates', cols: 2, slots: [s('Notif. date', 'QMDAT', 'NOTIF_DATE'), s('Time', 'MZEIT', 'NOTIFTIME'), s('Required start', 'STRMN', 'DESSTDATE'), s('Required end', 'LTRMN', 'DESENDDATE'), s('Reported by', 'QMNAM', 'REPORTEDBY')] },
  { key: 'sap-first-operation', tab: 'header', title: 'First operation', cols: 3, slots: [s('Operation', 'LTXA1'), s('Calc. key', 'INDET'), s('Acty Type', 'LARNT'), s('WkCtr/Plnt', 'ARBPL'), s('Ctrl key', 'STEUS'), s('Number', 'ANZZL'), s('Work durtn', 'ARBEI', 'WORKHOURS'), s('Oprtn dur.', 'DAUNO'), s('Person. no', 'OP_PERNR')] },
  { key: 'sap-costs', tab: 'costs', title: 'Costs', slots: [s('Estimated costs', 'USER4', 'ESTIMATED_COSTS'), s('Currency', 'WAERS')] },
  { key: 'sap-organization', tab: 'additional', title: 'Organization', layout: 'sap-rows', slots: [
    { label: 'Company Code', aliases: ['BUKRS'], textAliases: ['BUTXT', 'BUKRS_TXT', 'BUKRS_DESC'], size: 'xs' },
    { label: 'Controlling Area', aliases: ['KOKRS'], textAliases: ['KOKRS_TXT', 'KOKRS_TEXT', 'KOKRS_DESC'], size: 'xs' },
    { label: 'Responsible CCtr', aliases: ['KOSTV', 'RESPCCTR'], textAliases: ['KOSTV_TXT', 'KOSTV_TEXT', 'RESPCCTR_DESC'], size: 'sm' },
    { label: 'Profit Center', aliases: ['PRCTR'], textAliases: ['PRCTR_TXT', 'PRCTR_TEXT', 'PRCTR_DESC'], size: 'sm' },
    { label: 'Object Class', aliases: ['SCOPE', 'CLAS', 'OBJECTCLASS'], textAliases: ['OBJCLS_DESC'], size: 'sm' },
    { label: 'Process Group', aliases: ['PROCESS_GROUP'], size: 'xs' },
    { label: 'Main Plant', aliases: ['MAIN_PLANT'], textAliases: ['MAIN_PLT_DESC'], size: 'xs' },
  ] },
  { key: 'sap-location', tab: 'additional', title: 'Location', layout: 'sap-rows', slots: [
    { label: 'Controlling Area', aliases: ['KOKRS'], textAliases: ['KOKRS_TXT', 'KOKRS_TEXT', 'KOKRS_DESC'], size: 'xs' },
    { label: 'Company Code', aliases: ['BUKRS'], textAliases: ['BUTXT', 'BUKRS_TXT', 'BUKRS_DESC'], size: 'xs' },
    { label: 'Profit Center', aliases: ['PRCTR'], textAliases: ['PRCTR_TXT', 'PRCTR_TEXT', 'PRCTR_DESC'], size: 'sm' },
    { label: 'Maintenance Plant', aliases: ['SWERK'], textAliases: ['SWERK_TXT', 'PLANT_NAME', 'NAME1'], size: 'xs' },
    { label: 'Responsible Cost Center', aliases: ['KOSTV', 'RESPCCTR'], textAliases: ['KOSTV_TXT', 'KOSTV_TEXT', 'RESPCCTR_DESC'], size: 'sm' },
    { label: 'Cost Center', aliases: ['KOSTL'], textAliases: ['KOSTL_TXT', 'KOSTL_TEXT', 'KOSTL_DESC'], size: 'sm' },
    { label: 'ABC Indicator', aliases: ['ABCKZ'], textAliases: ['ABCTX', 'ABCKZ_TXT'], size: 'xs' },
    { label: 'Sort Field', aliases: ['EQFNR'], size: 'lg' },
  ] },
  { key: 'sap-plan', tab: 'planning', title: 'Generating Maintenance Plan', slots: [s('MaintenancePlan', 'WARPL', 'MNTPLAN'), s('Previous Call', 'PREV_CALL'), s('Call Number', 'ABNUM', 'CALL_NO'), s('Order Reference', 'LAST_ORDER', 'LAST_ORD'), s('MaintItem', 'WAPOS', 'MAINTITEM'), s('Completion Date', 'COMPL_DATE', 'PRODUCTION_FINISH_DATE')] },
  { key: 'sap-tasklist', tab: 'planning', title: 'Task Lists', slots: [s('Task List Type', 'PLNTY', 'TASK_LIST_TYPE'), s('Task List Group', 'PLNNR', 'TASK_LISTGRP'), s('Group Counter', 'PLNAL', 'GROUP_COUNTER')] },
  { key: 'sap-admin', tab: 'control', title: 'Administrative data', layout: 'sap-rows', slots: [
    { label: 'Entered By', aliases: ['ERNAM', 'ENTERED_BY'], size: 'sm' },
    { label: 'Created On', aliases: ['ERDAT', 'ENTER_DATE'], size: 'sm' },
    { label: 'Changed By', aliases: ['AENAM', 'CHANGED_BY'], size: 'sm' },
    { label: 'Changed On', aliases: ['AEDAT', 'CHANGE_DATE'], size: 'sm' },
    { label: 'Order Planning ID', aliases: ['ORDPLANID'], size: 'sm' },
  ] },
  { key: 'sap-planning-indicator', tab: 'control', title: 'Planning indicator', layout: 'sap-rows', slots: [
    { label: 'Indicator', aliases: ['ORDPLANID'], kind: 'radio', options: [{ value: '1', label: 'Planned order' }, { value: '3', label: 'Immediate order' }, { value: '2', label: 'Unplanned order' }] },
  ] },
  { key: 'sap-parameters', tab: 'control', title: 'Parameters', layout: 'sap-rows', rowCols: 2, slots: [
    { label: 'Costing Sheet', aliases: ['KALSM', 'CSTG_SHEET'], size: 'xs' },
    { label: 'Status Profile', aliases: ['STSMA'], size: 'sm' },
    { label: 'Overhead key', aliases: ['ZSCHL', 'OVERHEAD_KEY'], size: 'xs' },
    { label: 'PriorityType', aliases: ['ARTPR', 'PRIOTYPE'], size: 'xs' },
    { label: 'Plnd Costing Va', aliases: ['KLVARP', 'CSTGVAPPLN'], size: 'xs' },
    { label: 'Category', aliases: ['AUTYP'], size: 'xs' },
    { label: 'Act. Costing Va', aliases: ['KLVARI', 'CSTGVARACT'], size: 'xs' },
    { label: 'MaintProfile', aliases: ['MAINT_PROFILE'], size: 'sm' },
    { label: 'RA Key', aliases: ['ABGSL'], size: 'xs' },
    { label: 'ExternProfile', aliases: ['EXT_PROFILE'], size: 'sm' },
    { label: 'Op./act. incrmt', aliases: ['OP_INCR', 'AUFKT'], size: 'xs' },
    { label: 'Mat.Profile', aliases: ['MAT_PROFILE'], size: 'sm' },
    { label: 'Network Profile', aliases: ['NETWORK_PROFILE'], size: 'sm' },
  ] },
  { key: 'sap-reservations', tab: 'control', title: 'Reservations/purchase requisitions', layout: 'sap-rows', slots: [
    { label: 'Res./Purc. req.', aliases: ['RSORD'], kind: 'select', options: [{ value: '1', label: 'Never' }, { value: '2', label: 'From release' }, { value: '3', label: 'Immediately' }] },
  ] },
];

export interface WorkOrderSapTable { tab: string; title: string; aliases: string[]; columns: WorkOrderSapSlot[]; empty: string }
export const workOrderSapTables: WorkOrderSapTable[] = [
  { tab: 'costs', title: 'Cost overview', aliases: ['COSTS', 'COST_OVERVIEW', 'COST_OVER_VIEW', 'COST'], empty: 'The order has no costs', columns: [s('Value cat. descript.', 'VALUE_CAT', 'WRTKAT_TXT', 'DESCRIPTION', 'VALUE_CATEGORY'), s('Estimated costs', 'ESTIMATED', 'EST_COSTS', 'COSTS_EST'), s('Planned costs', 'PLANNED', 'PLAN_COSTS', 'COSTS_PLAN'), s('Actual costs', 'ACTUAL', 'ACT_COSTS', 'COSTS_ACT'), s('Crcy', 'WAERS', 'CURRENCY')] },
  { tab: 'costs', title: 'Key figures', aliases: ['KEY_FIGURES', 'COST_KEYFIGURES'], empty: 'No key figures returned by SAP', columns: [s('Key figure text', 'TEXT', 'KEY_FIGURE'), s('Actual value', 'VALUE', 'ACTUAL'), s('Crcy', 'WAERS', 'CURRENCY')] },
  { tab: 'partner', title: 'Partner', aliases: ['PARTNER', 'PARTNERS', 'IHPA'], empty: 'No partners returned by SAP', columns: [s('Function', 'PARVW', 'FUNCTION'), s('Partner', 'PARNR', 'PARTNER'), s('Name', 'NAME', 'NAME1')] },
  { tab: 'objects', title: 'Object List', aliases: ['OBJECTS', 'OBJECT_LIST', 'OBJK'], empty: 'No objects returned by SAP', columns: [s('Sort', 'SORTF', 'SORT', 'COUNTER'), s('Material', 'MATNR'), s('Material description', 'MAKTX', 'MATL_DESC'), s('Equipment', 'EQUNR', 'EQUIPMENT'), s('Object Description', 'EQKTX', 'EQUIDESCR'), s('Functional loc.', 'TPLNR', 'FUNCLOC_DISP', 'FUNCT_LOC'), s('FuncLocDescrip.', 'PLTXT', 'FUNCLDESCR'), s('Notification', 'IHNUM', 'QMNUM', 'NOTIF_NO'), s('Description', 'QMTXT', 'KTEXT', 'SHORT_TEXT')] },
];

export const WORK_ORDER_NESTED_SECTIONS = ['ORG_DATA', 'PLANNING', 'CONTROL_DATA'];
export function pickByAliases(source: Record<string, unknown> | undefined, aliases: string[]): unknown {
  if (!source) return undefined;
  const keys = Object.keys(source);
  for (const alias of aliases) {
    const key = keys.find(k => k.toUpperCase() === alias.toUpperCase());
    if (key !== undefined && source[key] !== undefined && source[key] !== null) return source[key];
  }
  // Display-only fallback: Work Order Fetch nests extra header data in these objects; top-level keys keep priority.
  for (const section of WORK_ORDER_NESTED_SECTIONS) {
    const nestedKey = keys.find(k => k.toUpperCase() === section);
    const nested = nestedKey ? source[nestedKey] : undefined;
    if (!nested || typeof nested !== 'object' || Array.isArray(nested)) continue;
    const nestedKeys = Object.keys(nested);
    for (const alias of aliases) {
      const key = nestedKeys.find(k => k.toUpperCase() === alias.toUpperCase());
      const value = key === undefined ? undefined : (nested as Record<string, unknown>)[key];
      if (value !== undefined && value !== null) return value === '0000-00-00' ? '' : value;
    }
  }
  return undefined;
}

/** Rows of a SAP table reply: arrays as-is; an object such as COST_OVER_VIEW yields its nested detail rows plus a totals row. */
export function sapTableRows(raw: unknown): Record<string, unknown>[] {
  const isRow = (row: unknown): row is Record<string, unknown> => !!row && typeof row === 'object' && !Array.isArray(row);
  if (Array.isArray(raw)) return raw.filter(isRow);
  if (!isRow(raw)) return [];
  const nested = Object.values(raw).find(Array.isArray) as unknown[] | undefined;
  const rows = nested ? nested.filter(isRow) : [];
  const pick = (k: string) => pickByAliases(raw, [k]);
  if (['TOTAL_COSTS_EST', 'TOTAL_COSTS_PLAN', 'TOTAL_COSTS_ACT'].some(k => pick(k) !== undefined)) {
    rows.push({ VALUE_CATEGORY: 'Total', COSTS_EST: pick('TOTAL_COSTS_EST') ?? '', COSTS_PLAN: pick('TOTAL_COSTS_PLAN') ?? '', COSTS_ACT: pick('TOTAL_COSTS_ACT') ?? '', CURRENCY: pick('CURRENCY') ?? '' });
  }
  return rows;
}
