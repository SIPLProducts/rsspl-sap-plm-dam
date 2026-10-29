import type { WorkOrderConfiguredField } from '@/lib/sapWorkOrderCreate';

// Presentation buckets only: SAP keys, field bindings and request values remain unchanged.
export const workOrderTabs = [
  { key: 'header', label: 'HeaderData' },
  { key: 'operations', label: 'Operations' },
  { key: 'components', label: 'Components' },
  { key: 'costs', label: 'Costs' },
  { key: 'partner', label: 'Partner' },
  { key: 'objects', label: 'Objects' },
  { key: 'additional', label: 'Additional Data' },
  { key: 'location', label: 'Location' },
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
  if (['ERNAM', 'ERDAT', 'AENAM', 'AEDAT', 'KALSM', 'ZSCHL', 'STSMA', 'AUTYP', 'AUFKT', 'IPHAS'].includes(key)) return 'control';
  if (['TPLNR', 'EQUNR', 'EQUIPMET', 'FUNCT_LOC', 'ASSEMBLY', 'BAUTL'].includes(key)) return 'reference';
  if (['IWERK', 'INGPR', 'VAPLZ', 'ILART', 'VAWRK', 'PLNGRP', 'MWRK_CENT', 'PLANT', 'QMNUM', 'PERNR'].includes(key)) return 'responsibility';
  if (['PRIOK', 'REVNR', 'GSTRP', 'GLTRP', 'GSUZP', 'GLUZP'].includes(key) || /date/i.test(field.dataType)) return 'dates';
  if (['WAERS', 'USER4', 'ESTIMATED_COSTS', 'ESTCOST', 'COSTS'].includes(key) || /cost|estimat/i.test(key)) return 'costs';
  if (['PARVW', 'PARNR', 'PARTNER', 'PARTNERS'].includes(key) || /^partner/i.test(key)) return 'partner';
  if (['OBJECTS', 'OBJK', 'SERNR', 'MATNR', 'OBJECT_LIST'].includes(key)) return 'objects';
  if (['MSAUS', 'AUSVN', 'AUSBS', 'AUZTV', 'AUZTB', 'AUSZT', 'MAUEH'].includes(key)) return 'malfunction';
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
export interface WorkOrderSapSlot { label: string; aliases: string[]; textAliases?: string[]; pairAliases?: string[]; inline?: { label: string; aliases: string[]; size?: 'xs' | 'sm' | 'md' | 'lg' }; kind?: 'checkbox'; size?: 'xs' | 'sm' | 'md' | 'lg' }
export interface WorkOrderSapSection { key: string; tab: string; title: string; slots: WorkOrderSapSlot[]; cols?: 2 | 3; subTab?: string; layout?: 'sap-rows' }
const s = (label: string, ...aliases: string[]): WorkOrderSapSlot => ({ label, aliases });
export const workOrderSapSections: WorkOrderSapSection[] = [
  { key: 'sap-person', tab: 'header', title: 'Person responsible', cols: 2, slots: [s('PlannerGrp', 'INGPR', 'PLNGRP'), s('Notifctn', 'QMNUM'), s('Planning Plant', 'IWERK'), s('Costs', 'USER4', 'ESTIMATED_COSTS'), s('Mn.wk.ctr', 'VAPLZ', 'GEWRK', 'MWRK_CENT'), s('Currency', 'WAERS'), s('Work Center Plant', 'VAWRK'), s('PMActType', 'ILART'), s('Person respons.', 'PERNR'), s('SystCond.', 'ANLZU')] },
  { key: 'sap-dates', tab: 'header', title: 'Dates', cols: 2, slots: [s('Bsc start', 'GSTRP'), s('Priority', 'PRIOK'), s('Basic fin.', 'GLTRP'), s('Revision', 'REVNR')] },
  { key: 'sap-reference', tab: 'header', title: 'Reference object', cols: 2, slots: [s('Func. Loc.', 'TPLNR', 'FUNCT_LOC'), s('Func. Loc. text', 'PLTXT'), s('Equipment', 'EQUNR', 'EQUIPMET'), s('Equipment text', 'EQKTX'), s('Assembly', 'BAUTL', 'ASSEMBLY')] },
  { key: 'sap-malfunction', tab: 'header', title: 'Malfnctn data', subTab: 'malfunction', cols: 3, slots: [s('Malf.Start', 'AUSVN'), s('Time', 'AUZTV'), s('Breakdown', 'MSAUS'), s('MalfEnd', 'AUSBS'), s('Time', 'AUZTB'), s('Breakdown dur.', 'AUSZT'), s('Unit', 'MAUEH')] },
  { key: 'sap-damage', tab: 'header', title: 'Damage', subTab: 'damage', cols: 2, slots: [s('Damage group', 'FEGRP'), s('Damage code', 'FECOD'), s('Text', 'FETXT')] },
  { key: 'sap-notif-dates', tab: 'header', title: 'Notif. dates', subTab: 'notif-dates', cols: 2, slots: [s('Notif. date', 'QMDAT'), s('Time', 'MZEIT'), s('Required start', 'STRMN'), s('Required end', 'LTRMN')] },
  { key: 'sap-first-operation', tab: 'header', title: 'First operation', cols: 3, slots: [s('Operation', 'LTXA1'), s('Calc. key', 'INDET'), s('Acty Type', 'LARNT'), s('WkCtr/Plnt', 'ARBPL'), s('Ctrl key', 'STEUS'), s('Number', 'ANZZL'), s('Work durtn', 'ARBEI', 'WORKHOURS'), s('Oprtn dur.', 'DAUNO'), s('Person. no', 'OP_PERNR')] },
  { key: 'sap-costs', tab: 'costs', title: 'Costs', slots: [s('Estimated costs', 'USER4', 'ESTIMATED_COSTS'), s('Currency', 'WAERS')] },
  { key: 'sap-organization', tab: 'additional', title: 'Organization', layout: 'sap-rows', slots: [
    { label: 'Company Code', aliases: ['BUKRS'], textAliases: ['BUTXT', 'BUKRS_TXT'], size: 'xs' },
    { label: 'Controlling Area', aliases: ['KOKRS'], textAliases: ['KOKRS_TXT', 'KOKRS_TEXT'], size: 'xs' },
    { label: 'Responsible CCtr', aliases: ['KOSTV'], textAliases: ['KOSTV_TXT', 'KOSTV_TEXT'], size: 'sm' },
    { label: 'Profit Center', aliases: ['PRCTR'], textAliases: ['PRCTR_TXT', 'PRCTR_TEXT'], size: 'sm' },
    { label: 'Object Class', aliases: ['SCOPE', 'CLAS'], size: 'sm' },
    { label: 'Processing group', aliases: ['PLGKZ'], size: 'xs' },
    { label: 'WBS Element', aliases: ['PSPEL'], size: 'md' },
    { label: 'Project Definition', aliases: ['PSPID', 'PROJN'], size: 'md' },
    { label: 'Subnetwrk of/Oprtn.', aliases: ['AUFNT'], pairAliases: ['APLZT'], size: 'sm' },
    { label: 'Ref. Element PM/PS', aliases: ['PSPRF'], size: 'lg' },
  ] },
  { key: 'sap-cockpit', tab: 'additional', title: 'Component Maintenance Cockpit Control', layout: 'sap-rows', slots: [
    { label: 'Order Code', aliases: ['ORDER_CODE'], size: 'xs' },
    { label: 'Priority', aliases: ['CMC_PRIO'], size: 'xs' },
    { label: 'Prio.Manually Chgd', aliases: ['PRIO_MANUAL'], kind: 'checkbox' },
  ] },
  { key: 'sap-location', tab: 'location', title: 'Location data', layout: 'sap-rows', slots: [
    { label: 'MaintPlant', aliases: ['SWERK'], textAliases: ['SWERK_TXT', 'PLANT_NAME', 'NAME1'], size: 'xs' },
    { label: 'Location', aliases: ['STORT'], size: 'sm' },
    { label: 'Room', aliases: ['MSGRP'], size: 'sm' },
    { label: 'Plant Section', aliases: ['BEBER'], size: 'xs' },
    { label: 'Work center', aliases: ['GEWRK_LOC', 'ARBPL_LOC'], textAliases: ['GEWRK_LOC_TXT', 'ARBPL_TXT', 'WORK_CENTER_TXT'], size: 'sm' },
    { label: 'ABC Indicator', aliases: ['ABCKZ'], textAliases: ['ABCTX', 'ABCKZ_TXT'], size: 'xs' },
    { label: 'Sort Field', aliases: ['EQFNR'], size: 'lg' },
  ] },
  { key: 'sap-account', tab: 'location', title: 'Account assignment', layout: 'sap-rows', slots: [
    { label: 'Company Code', aliases: ['BUKRS'], textAliases: ['BUTXT', 'BUKRS_TXT', 'ORT01'], size: 'xs' },
    { label: 'Asset', aliases: ['ANLNR'], pairAliases: ['ANLUN'], size: 'sm' },
    { label: 'Business Area', aliases: ['GSBER'], size: 'xs' },
    { label: 'Cost Center', aliases: ['KOSTL'], textAliases: ['KOSTL_TXT', 'KOSTL_TEXT'], size: 'sm', inline: { label: 'CO Area', aliases: ['KOKRS'] } },
    { label: 'WBS Element', aliases: ['PSPEL'], size: 'md' },
  ] },
  { key: 'sap-plan', tab: 'planning', title: 'Generating Maintenance Plan', slots: [s('MaintenancePlan', 'WARPL'), s('Previous Call', 'PREV_CALL'), s('Call Number', 'ABNUM'), s('Last order', 'LAST_ORDER'), s('MaintItem', 'WAPOS'), s('Completion Date', 'COMPL_DATE')] },
  { key: 'sap-tasklist', tab: 'planning', title: 'Task Lists', slots: [s('Task List Type', 'PLNTY'), s('Group', 'PLNNR'), s('Group Counter', 'PLNAL')] },
  { key: 'sap-admin', tab: 'control', title: 'Administrative data', slots: [s('Created by', 'ERNAM'), s('Created on', 'ERDAT'), s('Changed by', 'AENAM'), s('Changed on', 'AEDAT'), s('Costing sheet', 'KALSM'), s('Overhead key', 'ZSCHL'), s('Status profile', 'STSMA')] },
];

export interface WorkOrderSapTable { tab: string; title: string; aliases: string[]; columns: WorkOrderSapSlot[]; empty: string }
export const workOrderSapTables: WorkOrderSapTable[] = [
  { tab: 'costs', title: 'Cost overview', aliases: ['COSTS', 'COST_OVERVIEW', 'COST'], empty: 'The order has no costs', columns: [s('Value cat. descript.', 'VALUE_CAT', 'WRTKAT_TXT', 'DESCRIPTION'), s('Estimated costs', 'ESTIMATED', 'EST_COSTS'), s('Planned costs', 'PLANNED', 'PLAN_COSTS'), s('Actual costs', 'ACTUAL', 'ACT_COSTS'), s('Crcy', 'WAERS', 'CURRENCY')] },
  { tab: 'costs', title: 'Key figures', aliases: ['KEY_FIGURES', 'COST_KEYFIGURES'], empty: 'No key figures returned by SAP', columns: [s('Key figure text', 'TEXT', 'KEY_FIGURE'), s('Actual value', 'VALUE', 'ACTUAL'), s('Crcy', 'WAERS', 'CURRENCY')] },
  { tab: 'partner', title: 'Partner', aliases: ['PARTNER', 'PARTNERS', 'IHPA'], empty: 'No partners returned by SAP', columns: [s('Function', 'PARVW', 'FUNCTION'), s('Partner', 'PARNR', 'PARTNER'), s('Name', 'NAME', 'NAME1')] },
  { tab: 'objects', title: 'Object List', aliases: ['OBJECTS', 'OBJECT_LIST', 'OBJK'], empty: 'No objects returned by SAP', columns: [s('Sort', 'SORTF', 'SORT'), s('Serial No.', 'SERNR'), s('Material', 'MATNR'), s('Material description', 'MAKTX'), s('Equipment', 'EQUNR'), s('Object Description', 'EQKTX'), s('Functional loc.', 'TPLNR'), s('FuncLocDescrip.', 'PLTXT'), s('Notification', 'IHNUM', 'QMNUM'), s('Description', 'QMTXT', 'KTEXT'), s('Assembly', 'BAUTL')] },
];

export function pickByAliases(source: Record<string, unknown> | undefined, aliases: string[]): unknown {
  if (!source) return undefined;
  const keys = Object.keys(source);
  for (const alias of aliases) {
    const key = keys.find(k => k.toUpperCase() === alias.toUpperCase());
    if (key !== undefined && source[key] !== undefined && source[key] !== null) return source[key];
  }
  return undefined;
}
