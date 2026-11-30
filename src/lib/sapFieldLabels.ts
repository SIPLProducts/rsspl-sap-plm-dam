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
