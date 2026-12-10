import type { WorkOrderConfiguredField } from '@/lib/sapWorkOrderCreate';

/** SAP Operation Overview (General) column order and labels; aliases map to API keys. */
export const OPERATION_COLUMNS: { label: string; title: string; aliases: string[]; width: number; readOnly?: boolean; pm03Only?: boolean }[] = [
  { label: 'Operation No. *', title: 'Operation number', aliases: ['ACTIVITY', 'VORNR'], width: 120 },
  { label: 'Work Center *', title: 'Work center', aliases: ['ARBPL', 'WORK_CNTR'], width: 140 },
  { label: 'Plant *', title: 'Plant', aliases: ['WERKS', 'PLANT'], width: 110 },
  { label: 'Control Key *', title: 'Control key', aliases: ['STEUS', 'CONTROL_KEY'], width: 130 },
  { label: 'Operation Description *', title: 'Operation description', aliases: ['LTXA1', 'DESCRIPTION'], width: 240 },
  { label: 'Actual Work', title: 'Actual work', aliases: ['WORK_ACTUAL', 'ISMNW', 'ACT_WORK'], width: 120, readOnly: true },
  { label: 'Work', title: 'Work', aliases: ['WORKHOURS', 'ARBEI', 'WORK_ACTIVITY'], width: 120 },
  { label: 'Work Unit', title: 'Work unit', aliases: ['ARBEH', 'UN_WORK'], width: 120 },
  { label: 'No. of Capacities', title: 'Number of capacities', aliases: ['ANZZL', 'ANZMA', 'NUMBER_OF_CAPACITIES'], width: 140 },
  { label: 'Duration', title: 'Normal duration', aliases: ['DAUNO', 'DURATION_NORMAL'], width: 110 },
  { label: 'Duration Unit', title: 'Duration unit', aliases: ['DAUNE', 'DAUNORE', 'DURATION_NORMAL_UNIT'], width: 130 },
  { label: 'Calculation Key', title: 'Calculation key', aliases: ['INDET', 'CALC_KEY'], width: 130 },
  { label: 'Confirmation Number', title: 'Confirmation number', aliases: ['RUECK', 'CONF_NO', 'CONFIRMATION_NUMBER', 'CONF_NUMBER', 'CONFIRMATION'], width: 150, readOnly: true },
  { label: 'Purchase Requisition', title: 'Purchase requisition', aliases: ['BANFN', 'PREQ_NO'], width: 150, readOnly: true, pm03Only: true },
  { label: 'Requisition Item', title: 'Requisition item', aliases: ['BNFPO', 'PREQ_ITEM'], width: 130, readOnly: true, pm03Only: true },
];

/** Hidden from the table only; their configured values still go to SAP. */
export const HIDDEN_OPERATION_KEYS = ['KTSCH', 'STANDARD_TEXT_KEY', 'VSTTXT', 'RUECK', 'OFMNW'];

export const OPERATION_SUB_TABS = ['General', 'Internal', 'External', 'Dates', 'Act. Data', 'Enhancement'] as const;

export interface OperationColumn { id: string; label: string; title: string; width: number; field?: WorkOrderConfiguredField; aliases?: string[]; readOnly?: boolean; pm03Only?: boolean }

/** Orders configured operation fields in SAP layout; unmatched SAP columns have no field (read-only). */
export function arrangeOperationColumns(fields: WorkOrderConfiguredField[]): OperationColumn[] {
  const used = new Set<WorkOrderConfiguredField>();
  const columns: OperationColumn[] = OPERATION_COLUMNS.map((col, i) => {
    const field = col.readOnly ? undefined : fields.find(f => !used.has(f) && col.aliases.includes(f.key.toUpperCase()));
    if (field) used.add(field);
    return { id: field?.path ?? `sap-layout.${i}`, label: col.label, title: col.title, width: col.width, field, aliases: col.aliases, readOnly: col.readOnly, pm03Only: col.pm03Only };
  });
  // Unmatched configured fields stay in the SAP payload but are not shown.
  return columns;
}
