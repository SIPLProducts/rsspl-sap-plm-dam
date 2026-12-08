/** Human-readable labels for raw SAP technical field names (display only; SAP keys are never changed). */
const LABELS: Record<string, string> = {
  AUFNR: 'Work Order', QMNUM: 'Notification', EQUNR: 'Equipment', TPLNR: 'Functional Location',
  PRIOK: 'Priority', QMART: 'Notification Type', AUART: 'Order Type', QMTXT: 'Description', KTEXT: 'Description',
  WERKS: 'Plant', IWERK: 'Planning Plant', SWERK: 'Maintenance Plant', INGRP: 'Planner Group', ARBPL: 'Work Centre',
  GEWRK: 'Main Work Centre', BUKRS: 'Company Code', TXT04: 'Status', STAT: 'Status', ERDAT: 'Created On', ERNAM: 'Created By',
  QMDAT: 'Notification Date', STRMN: 'Required Start', LTRMN: 'Required End', GSTRP: 'Basic Start', GLTRP: 'Basic Finish',
  ILART: 'Maint. Activity Type', MSAUS: 'Breakdown', AUSVN: 'Malfunction Start', AUSBS: 'Malfunction End', QMNAM: 'Reported By',
  MATNR: 'Material', LGORT: 'Storage Location', MENGE: 'Quantity', MEINS: 'Unit', VORNR: 'Operation', LTXA1: 'Operation Text',
  STEUS: 'Control Key', EQKTX: 'Equipment Description', PLTXT: 'Location Description', NAME1: 'Name', RUECK: 'Confirmation',
  RMZHL: 'Confirmation Counter', OPER_NO: 'Operation No.', MSGTXT: 'Message', ZUSER: 'User ID',
};

export const humanizeSapField = (key: string): string => {
  const raw = String(key || '').replace(/\[\]$/g, '');
  const last = raw.split('.').pop() || raw;
  const hit = LABELS[last.toUpperCase()];
  if (hit) return hit;
  if (/^[A-Z0-9_]+$/.test(last) && last.includes('_')) return last.toLowerCase().split('_').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
  if (/[a-z][A-Z]/.test(last)) return last.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
  return last;
};

/** Work Order field descriptions from the SAP Work Order API document (display only). */
export const WORK_ORDER_FIELD_LABELS: Record<string, string> = {
  ORDER: 'Order Number', AUFNR: 'Order Number', TXT04: 'System Status Code', STATUS: 'Detailed Order Processing Status',
  AUART: 'Order Type', KTEXT: 'Order Short Text / Description', PRIOK: 'Priority', QMNUM: 'Notification Number',
  TPLNR: 'Functional Location', EQUNR: 'Equipment Number', INGPR: 'Planner Group', IWERK: 'Maintenance Planning Plant',
  ANLZU: 'System Condition', GEWRK: 'Main Work Center', VAPLZ: 'Main Work Center / Work Center', VAWRK: 'Work Center Plant',
  ILART: 'Maintenance Activity Type', LARNT: 'Activity Type', SWERK: 'Maintenance Plant', GSTRP: 'Basic Start Date',
  GLTRP: 'Basic Finish Date', KOSTL: 'Cost Center', BUKRS: 'Company Code', GSUZP: 'Basic Start Time',
  ARBPL: 'Work Center', WERKS: 'Plant', STEUS: 'Control Key', LTXA1: 'Operation Short Text', ANZZL: 'Number of Persons',
  ARBEH: 'Work Unit', ACTIVITY: 'Activity / Operation Number', WORKHOURS: 'Work Hours', DAUNO: 'Duration',
  VSTTXT: 'Operation Text', RUECK: 'Confirmation Number', OFMNW: 'Operation Value', ITEMNO: 'Component Item Number',
  MATNR: 'Material Number', LGORT: 'Storage Location', MENGE: 'Component Quantity', PRODUCTTYPE: 'Product Type',
  SPECIAL_STOCK: 'Special Stock', EKGRP: 'Purchasing Group', RSNUM: 'Reservation Number', RSPOS: 'Reservation Item',
  BANFN: 'Purchase Requisition', BNFPO: 'Requisition Item', WORK_ACTUAL: 'Actual Work', DAUNORE: 'Duration Unit', CALC_KEY: 'Calculation Key',
  MATKL: 'Material Group', MEINS: 'Unit', PREIS: 'Price', WAERS: 'Currency', PEINH: 'Price Unit', KONNR: 'Contract', KTPNR: 'Contract Item', PLANT: 'Plant',
  REVNR: 'Revision', ITEM_CAT: 'Item Category', MATXT: 'Material Description', EINHEIT: 'Unit of Measure', BDTER: 'Requirement Date',
};

export const workOrderFieldLabel = (key: string): string | undefined => {
  const last = String(key || '').replace(/\[\]$/g, '').split('.').pop() || '';
  return WORK_ORDER_FIELD_LABELS[last.toUpperCase()];
};

const KEEP_SUFFIX = new Set(['MTTR', 'MTBF', 'RGP', 'NRGP']);

/** Display-only: strips a trailing " (SAPKEY)" from a label and turns a bare SAP key into a friendly name. Never use for request keys. */
export const displayFieldLabel = (label: unknown): string => {
  const text = String(label ?? '');
  const stripped = text.replace(/\s+\(([A-Z][A-Z0-9_/]{2,})\)(?=\s*\*?\s*$)/, (m, key) => KEEP_SUFFIX.has(key) ? m : '');
  const core = stripped.replace(/\s*\*\s*$/, '');
  const star = core.length !== stripped.length ? stripped.slice(core.length) : '';
  if (/^[A-Z][A-Z0-9_]*(\.[A-Z0-9_]+)*(\[\])?$/.test(core) && /[A-Z]{3,}|_/.test(core)) {
    return (workOrderFieldLabel(core) ?? humanizeSapField(core)) + star;
  }
  return stripped;
};
