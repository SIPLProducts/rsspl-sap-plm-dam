import type { WorkOrderConfiguredField } from '@/lib/sapWorkOrderCreate';

/** SAP Component Overview (Gen. Data) column order and labels; aliases map to API keys. */
export const COMPONENT_COLUMNS: { label: string; title: string; aliases: string[]; width: number; readOnly?: boolean }[] = [
  { label: 'Item', title: 'Item number', aliases: ['ITEMNO', 'POSNR', 'ITEM_NUMBER'], width: 70 },
  { label: 'Component', title: 'Component material', aliases: ['MATNR', 'MATERIAL', 'COMPONENT'], width: 160 },
  { label: 'Description', title: 'Description', aliases: ['MATXT', 'MAKTX', 'DESCRIPTION', 'MATL_DESC'], width: 220 },
  { label: 'Reqmt Qty', title: 'Requirement quantity', aliases: ['MENGE', 'BDMNG', 'REQUIREMENT_QUANTITY'], width: 100 },
  { label: 'UM', title: 'Unit of measure', aliases: ['EINHEIT', 'MEINS', 'UOM', 'REQUIREMENT_QUANTITY_UNIT'], width: 60 },
  { label: 'IC', title: 'Item category', aliases: ['ITEM_CAT', 'POSTP', 'ITEM_CATEGORY'], width: 60 },
  { label: 'SLoc', title: 'Storage location', aliases: ['LGORT', 'STGE_LOC', 'STORAGE_LOCATION'], width: 80 },
  { label: 'Plnt', title: 'Plant', aliases: ['WERKS', 'PLANT'], width: 70 },
  { label: 'OpAc', title: 'Operation/Activity', aliases: ['VORNR', 'ACTIVITY', 'OPERATION'], width: 70 },
  { label: 'Reservation no.', title: 'Reservation number', aliases: ['RSNUM', 'RESERVATION', 'RESERV_NO'], width: 110, readOnly: true },
  { label: 'PR NO', title: 'Purchase requisition number', aliases: ['BANFN', 'PREQ_NO', 'PR_NO'], width: 110, readOnly: true },
];

/** Hidden from the table only; their configured values still go to SAP. */
export const HIDDEN_COMPONENT_KEYS = ['PRODUCTTYPE', 'BDTER'];

export const COMPONENT_SUB_TABS = ['Gen. Data', 'Purch.', 'List', 'Graphics', 'Assy', 'Material Where-Used', 'Repl.', 'Catalog'] as const;

export interface ComponentColumn { id: string; label: string; title: string; width: number; field?: WorkOrderConfiguredField; readOnly?: boolean; aliases?: string[] }

const humanise = (field: WorkOrderConfiguredField) => {
  const raw = field.label.replace(/^COMPONENTS\[\]\./i, '');
  return raw === field.label ? field.label : raw.replace(/_/g, ' ');
};

/** Orders configured component fields in SAP layout; unmatched SAP columns have no field (screen-only). */
export function arrangeComponentColumns(fields: WorkOrderConfiguredField[]): ComponentColumn[] {
  const used = new Set<WorkOrderConfiguredField>();
  const columns: ComponentColumn[] = COMPONENT_COLUMNS.map((col, i) => {
    const field = col.readOnly ? undefined : fields.find(f => !used.has(f) && col.aliases.includes(f.key.toUpperCase()));
    if (field) used.add(field);
    return { id: field?.path ?? `sap-component.${i}`, label: col.label, title: col.title, width: col.width, field, readOnly: col.readOnly, aliases: col.aliases };
  });
  // Unmatched configured fields stay in the SAP payload but are not shown.
  return columns;
}
