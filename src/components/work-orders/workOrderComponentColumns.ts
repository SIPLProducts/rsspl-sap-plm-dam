import type { WorkOrderConfiguredField } from '@/lib/sapWorkOrderCreate';

/** SAP Component Overview (Gen. Data) column order and labels; aliases map to API keys. */
export const COMPONENT_COLUMNS: { label: string; title: string; aliases: string[]; width: number }[] = [
  { label: 'Item', title: 'Item number', aliases: ['ITEMNO', 'POSNR', 'ITEM_NUMBER'], width: 70 },
  { label: 'Component', title: 'Component material', aliases: ['MATNR', 'MATERIAL', 'COMPONENT'], width: 160 },
  { label: 'Description', title: 'Description', aliases: ['MATXT', 'MAKTX', 'DESCRIPTION', 'MATL_DESC'], width: 220 },
  { label: 'Lo...', title: 'Long text exists', aliases: ['LTXSP', 'LONG_TEXT'], width: 60 },
  { label: 'Reqmt Qty', title: 'Requirement quantity', aliases: ['MENGE', 'BDMNG', 'REQUIREMENT_QUANTITY'], width: 100 },
  { label: 'UM', title: 'Unit of measure', aliases: ['EINHEIT', 'MEINS', 'UOM', 'REQUIREMENT_QUANTITY_UNIT'], width: 60 },
  { label: 'IC', title: 'Item category', aliases: ['ITEM_CAT', 'POSTP', 'ITEM_CATEGORY'], width: 60 },
  { label: 'S...', title: 'Special stock', aliases: ['SOBKZ', 'SPECIAL_STOCK'], width: 60 },
  { label: 'SLoc', title: 'Storage location', aliases: ['LGORT', 'STGE_LOC', 'STORAGE_LOCATION'], width: 80 },
  { label: 'Plnt', title: 'Plant', aliases: ['WERKS', 'PLANT'], width: 70 },
  { label: 'OpAc', title: 'Operation/Activity', aliases: ['VORNR', 'ACTIVITY', 'OPERATION'], width: 70 },
  { label: 'Batch', title: 'Batch', aliases: ['CHARG', 'BATCH'], width: 100 },
  { label: 'Proc. Cat.', title: 'Procurement category', aliases: ['PROC_CAT', 'BEIKZ', 'PROCUREMENT_CATEGORY'], width: 90 },
];

/** Hidden from the table only; their configured values still go to SAP. */
export const HIDDEN_COMPONENT_KEYS = ['PRODUCTTYPE', 'BDTER'];

export const COMPONENT_SUB_TABS = ['Gen. Data', 'Purch.', 'List', 'Graphics', 'Assy', 'Material Where-Used', 'Repl.', 'Catalog'] as const;

export interface ComponentColumn { id: string; label: string; title: string; width: number; field?: WorkOrderConfiguredField }

const humanise = (field: WorkOrderConfiguredField) => {
  const raw = field.label.replace(/^COMPONENTS\[\]\./i, '');
  return raw === field.label ? field.label : raw.replace(/_/g, ' ');
};

/** Orders configured component fields in SAP layout; unmatched SAP columns have no field (screen-only). */
export function arrangeComponentColumns(fields: WorkOrderConfiguredField[]): ComponentColumn[] {
  const used = new Set<WorkOrderConfiguredField>();
  const columns: ComponentColumn[] = COMPONENT_COLUMNS.map((col, i) => {
    const field = fields.find(f => !used.has(f) && col.aliases.includes(f.key.toUpperCase()));
    if (field) used.add(field);
    return { id: field?.path ?? `sap-component.${i}`, label: col.label, title: col.title, width: col.width, field };
  });
  fields.filter(f => !used.has(f) && !HIDDEN_COMPONENT_KEYS.includes(f.key.toUpperCase())).forEach(f => columns.push({ id: f.path, label: humanise(f), title: f.key, width: 130, field: f }));
  return columns;
}
