/** Explicitly supported component purchasing fields; operation/service contracts are separate. */
export const COMPONENT_PURCHASING_FIELDS = [
  { popup: 'EKGRP', sap: 'EKGRP', aliases: ['EKGRP', 'PUR_GROUP'] },
  { popup: 'SAKTO', sap: 'GL_ACCOUNT', aliases: ['GL_ACCOUNT', 'SAKTO', 'COST_ELEMENT'] },
  { popup: 'PREIS', sap: 'PRICE', aliases: ['PRICE', 'PREIS'] },
  { popup: 'WAERS', sap: 'CURRENCY', aliases: ['CURRENCY', 'WAERS'] },
  { popup: 'PEINH', sap: 'PRICE_UNIT', aliases: ['PRICE_UNIT', 'PEINH'] },
  { popup: 'MATKL', sap: 'MATL_GROUP', aliases: ['MATL_GROUP', 'MATKL'] },
  { popup: 'EKORG', sap: 'PURCH_ORG', aliases: ['PURCH_ORG', 'EKORG'] },
  { popup: 'AFNAM', sap: 'PREQ_NAME', aliases: ['PREQ_NAME', 'AFNAM'] },
  { popup: 'BEDNR', sap: 'TRACKINGNO', aliases: ['TRACKINGNO', 'BEDNR'] },
] as const;

const read = (row: Record<string, unknown>, aliases: readonly string[]) => {
  for (const alias of aliases) {
    const key = Object.keys(row).find(key => key.toUpperCase() === alias);
    const value = key === undefined ? undefined : row[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') return value;
  }
  return '';
};

/** Canonical values also provide an alias-normalized baseline for Change action comparison. */
export function componentPurchasingValues(live: Record<string, unknown> = {}, drafts: Record<string, unknown> = {}) {
  return Object.fromEntries(COMPONENT_PURCHASING_FIELDS.map(field => {
    const edited = drafts[field.popup];
    const raw = edited === undefined || edited === null ? read(live, field.aliases) : edited;
    const text = String(raw ?? '').trim();
    const value = (field.sap === 'PRICE' || field.sap === 'PRICE_UNIT') && text !== '' && Number.isFinite(Number(text)) ? Number(text) : text;
    return [field.sap, value];
  }));
}

/** Only matching-material values may become writes; confirmed clears remain explicit. */
export function componentPurchasingDrafts(material: string, fetched: { material: string; values: Record<string, string> } | undefined, saved: Record<string, string>) {
  const staleSaved = saved._MATERIAL !== undefined && saved._MATERIAL !== material;
  const staleFetch = fetched !== undefined && fetched.material !== material;
  const values = { ...(fetched?.material === material ? fetched.values : {}), ...(staleSaved ? {} : saved) };
  return Object.fromEntries(COMPONENT_PURCHASING_FIELDS.flatMap(field => {
    const value = values[field.popup];
    return value !== undefined ? [[field.popup, value]] : staleSaved || staleFetch ? [[field.popup, '']] : [];
  }));
}