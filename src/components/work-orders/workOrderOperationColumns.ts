import type { WorkOrderConfiguredField } from '@/lib/sapWorkOrderCreate';

/** SAP Operation Overview (General) column order and labels; aliases map to API keys. */
export const OPERATION_COLUMNS: { label: string; title: string; aliases: string[]; width: number }[] = [
  { label: 'OpAc', title: 'Operation/Activity', aliases: ['ACTIVITY', 'VORNR'], width: 80 },
  { label: 'SOp', title: 'Sub-operation', aliases: ['UVORN', 'SUB_ACTIVITY'], width: 70 },
  { label: 'Work ctr', title: 'Work center', aliases: ['ARBPL', 'WORK_CNTR'], width: 110 },
  { label: 'Plant', title: 'Plant', aliases: ['WERKS', 'PLANT'], width: 80 },
  { label: 'Cont...', title: 'Control key', aliases: ['STEUS', 'CONTROL_KEY'], width: 80 },
  { label: 'Operation short text', title: 'Operation short text', aliases: ['LTXA1', 'DESCRIPTION'], width: 220 },
  { label: 'Actual work', title: 'Actual work', aliases: ['ISMNW', 'ACTUAL_WORK'], width: 100 },
  { label: 'Work', title: 'Work', aliases: ['WORKHOURS', 'ARBEI', 'WORK_ACTIVITY'], width: 90 },
  { label: 'Un', title: 'Work unit', aliases: ['ARBEH', 'UN_WORK'], width: 70 },
  { label: 'Number', title: 'Number of capacities', aliases: ['ANZZL', 'NUMBER_OF_CAPACITIES'], width: 80 },
  { label: 'Dur.', title: 'Normal duration', aliases: ['DAUNO', 'DURATION_NORMAL'], width: 80 },
  { label: 'Un', title: 'Duration unit', aliases: ['DAUNE', 'DURATION_NORMAL_UNIT'], width: 70 },
  { label: 'C.Key', title: 'Calculation key', aliases: ['INDET', 'CALC_KEY'], width: 130 },
  { label: 'ActTyp', title: 'Activity type', aliases: ['LARNT', 'ACTTYPE'], width: 100 },
];

/** Hidden from the table only; their configured values still go to SAP. */
export const HIDDEN_OPERATION_KEYS = ['KTSCH', 'STANDARD_TEXT_KEY', 'VSTTXT', 'RUECK', 'OFMNW'];

export const OPERATION_SUB_TABS = ['General', 'Internal', 'External', 'Dates', 'Act. Data', 'Enhancement'] as const;

export interface OperationColumn { id: string; label: string; title: string; width: number; field?: WorkOrderConfiguredField }

const humanise = (field: WorkOrderConfiguredField) => {
  const raw = field.label.replace(/^OPERATIONS\[\]\./i, '');
  return raw === field.label ? field.label : raw.replace(/_/g, ' ');
};

/** Orders configured operation fields in SAP layout; unmatched SAP columns have no field (read-only). */
export function arrangeOperationColumns(fields: WorkOrderConfiguredField[]): OperationColumn[] {
  const used = new Set<WorkOrderConfiguredField>();
  const columns: OperationColumn[] = OPERATION_COLUMNS.map((col, i) => {
    const field = fields.find(f => !used.has(f) && col.aliases.includes(f.key.toUpperCase()));
    if (field) used.add(field);
    return { id: field?.path ?? `sap-layout.${i}`, label: col.label, title: col.title, width: col.width, field };
  });
  fields.filter(f => !used.has(f) && !HIDDEN_OPERATION_KEYS.includes(f.key.toUpperCase())).forEach(f => columns.push({ id: f.path, label: humanise(f), title: f.key, width: 130, field: f }));
  return columns;
}
