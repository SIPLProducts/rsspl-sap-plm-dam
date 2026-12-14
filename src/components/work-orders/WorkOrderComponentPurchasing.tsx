import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export const componentPurchasingFields = [
  { label: 'Price', aliases: ['PRICE', 'PREIS'] },
  { label: 'Currency', aliases: ['CURRENCY', 'WAERS'] },
  { label: 'Price Unit', aliases: ['PRICE_UNIT', 'PEINH'] },
  { label: 'Material Group', aliases: ['MATL_GROUP', 'MATKL'] },
  { label: 'Material Group Description', aliases: ['MATL_GROUP_DESC', 'MATKL_DESC', 'WGBEZ', 'MATERIAL_GROUP_DESCRIPTION'] },
  { label: 'Purchasing Group', aliases: ['EKGRP', 'PUR_GROUP'] },
  { label: 'Purchasing Group Description', aliases: ['EKGRP_DESC', 'PUR_GROUP_DESC', 'EKNAM', 'PURCHASING_GROUP_DESCRIPTION'] },
  { label: 'Purchasing Organization', aliases: ['PURCH_ORG', 'EKORG'] },
  { label: 'Purchasing Organization Description', aliases: ['PURCH_ORG_DESC', 'EKORG_DESC', 'EKOTX', 'PURCHASING_ORGANIZATION_DESCRIPTION'] },
  { label: 'Cost Element / G/L Account', aliases: ['GL_ACCOUNT', 'SAKTO'] },
  { label: 'G/L Account Description', aliases: ['GL_ACCOUNT_DESC', 'SAKTO_DESC', 'TXT50', 'GL_ACCOUNT_DESCRIPTION'] },
  { label: 'Requisitioner', aliases: ['PREQ_NAME', 'AFNAM'] },
  { label: 'Tracking Number', aliases: ['TRACKINGNO', 'BEDNR'] },
];

/** Read only SAP scalars; a blank alias cannot hide a populated alternate key. */
export function componentPurchasingValue(row: Record<string, unknown>, aliases: string[]): string {
  for (const alias of aliases) {
    const key = Object.keys(row).find(key => key.toUpperCase() === alias);
    const value = key === undefined ? undefined : row[key];
    if (typeof value !== 'string' && typeof value !== 'number') continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return '';
}

const columns = [
  { label: 'Item', aliases: ['ITEMNO', 'POSNR', 'ITEM_NUMBER'] },
  { label: 'Component', aliases: ['MATNR', 'MATERIAL', 'COMPONENT'] },
  { label: 'Description', aliases: ['MATXT', 'MAKTX', 'DESCRIPTION', 'MATL_DESC'] },
  ...componentPurchasingFields,
];

export function WorkOrderComponentPurchasing({ rows }: { rows: Record<string, unknown>[] }) {
  return <div className="work-order-table-scroll" role="tabpanel" aria-label="Component Purchasing">
    <Table className="min-w-max text-xs">
      <TableHeader><TableRow>{columns.map((column, index) => <TableHead key={column.label} className={`h-8 px-2 whitespace-nowrap ${index === 0 ? 'sticky left-0 z-10' : ''}`}>{column.label}</TableHead>)}</TableRow></TableHeader>
      <TableBody>{rows.length === 0 ? <TableRow><TableCell colSpan={columns.length} className="py-8 text-center text-muted-foreground">No components returned.</TableCell></TableRow> : rows.map((row, index) => <TableRow key={index}>{columns.map((column, columnIndex) => <TableCell key={column.label} className={`px-2 py-2 whitespace-nowrap text-foreground ${columnIndex === 0 ? 'sticky left-0 z-10 bg-background' : ''}`}>{componentPurchasingValue(row, column.aliases)}</TableCell>)}</TableRow>)}</TableBody>
    </Table>
  </div>;
}