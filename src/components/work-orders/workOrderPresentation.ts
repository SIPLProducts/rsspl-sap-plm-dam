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