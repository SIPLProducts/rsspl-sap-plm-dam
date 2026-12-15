import type { WorkOrderConfiguredField } from '@/lib/sapWorkOrderCreate';

/** SAP Component Overview (Gen. Data) column order and labels; aliases map to API keys. */
export const COMPONENT_COLUMNS: { label: string; title: string; aliases: string[]; width: number; readOnly?: boolean; multiline?: boolean }[] = [
  { label: 'Item', title: 'Item number', aliases: ['ITEMNO', 'POSNR', 'ITEM_NUMBER'], width: 70 },
  { label: 'Component', title: 'Component material', aliases: ['MATNR', 'MATERIAL', 'COMPONENT'], width: 160 },
  { label: 'Description', title: 'Description', aliases: ['MATXT', 'MAKTX', 'DESCRIPTION', 'MATL_DESC'], width: 320, multiline: true },
  { label: 'Reqmt Qty', title: 'Requirement quantity', aliases: ['MENGE', 'BDMNG', 'REQUIREMENT_QUANTITY'], width: 100 },
  { label: 'UM', title: 'Unit of Measure (EA, KG, M, etc.)', aliases: ['EINHEIT', 'MEINS', 'UOM', 'REQUIREMENT_QUANTITY_UNIT'], width: 60 },
  { label: 'IC', title: 'Item Category', aliases: ['ITEM_CAT', 'POSTP', 'ITEM_CATEGORY'], width: 160 },
  { label: 'SLoc', title: 'Storage Location', aliases: ['LGORT', 'STGE_LOC', 'STORAGE_LOCATION'], width: 80 },
  { label: 'Plnt', title: 'Plant', aliases: ['WERKS', 'PLANT'], width: 70 },
  { label: 'Movement Type', title: 'Goods movement type', aliases: ['MOVE_TYPE', 'BWART'], width: 100, readOnly: true },
  { label: 'Operation No. *', title: 'Operation number (required)', aliases: ['OPER_NO', 'VORNR', 'ACTIVITY', 'OPERATION'], width: 110 },
  { label: 'Reservation Number', title: 'Reservation number', aliases: ['RSNUM', 'RESERV_NO'], width: 120, readOnly: true },
  { label: 'Reservation Item', title: 'Reservation item', aliases: ['RSPOS', 'RES_ITEM'], width: 100, readOnly: true },
  { label: 'Purchase Requisition', title: 'Purchase requisition', aliases: ['BANFN', 'PREQ_NO'], width: 140, readOnly: true },
  { label: 'Requisition Item', title: 'Requisition item', aliases: ['BNFPO', 'PREQ_ITEM'], width: 100, readOnly: true },
];

/** Hidden from the table only; their configured values still go to SAP. */
export const HIDDEN_COMPONENT_KEYS = ['PRODUCTTYPE', 'BDTER'];

export const COMPONENT_SUB_TABS = ['Gen. Data', 'Purch.', 'List', 'Graphics', 'Assy', 'Material Where-Used', 'Repl.', 'Catalog'] as const;

export interface ComponentColumn { id: string; label: string; title: string; width: number; field?: WorkOrderConfiguredField; readOnly?: boolean; multiline?: boolean; aliases?: string[] }

/** Orders configured component fields in SAP layout; unmatched SAP columns have no field (screen-only). */
export function arrangeComponentColumns(fields: WorkOrderConfiguredField[], includeWithdrawnQuantity = false): ComponentColumn[] {
  const used = new Set<WorkOrderConfiguredField>();
  const columns: ComponentColumn[] = COMPONENT_COLUMNS.map((col, i) => {
    const field = col.readOnly ? undefined : fields.find(f => !used.has(f) && col.aliases.includes(f.key.toUpperCase()));
    if (field) used.add(field);
    return { id: field?.path ?? `sap-component.${i}`, label: col.label, title: col.title, width: col.width, field, readOnly: col.readOnly, multiline: col.multiline, aliases: col.aliases };
  });
  if (includeWithdrawnQuantity) {
    const quantityIndex = columns.findIndex(col => col.aliases?.includes('REQUIREMENT_QUANTITY'));
    columns.splice(quantityIndex + 1, 0, {
      id: 'sap-component.withdrawn-quantity', label: 'Withdrawn Quantity', title: 'Withdrawn quantity',
      width: 140, readOnly: true, aliases: ['WITHD_QUAN'],
    });
  }
  // Unmatched configured fields stay in the SAP payload but are not shown.
  return columns;
}
