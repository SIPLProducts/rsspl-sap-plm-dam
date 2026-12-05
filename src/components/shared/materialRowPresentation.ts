/** Presentation-only check: identifiers and template metadata do not make a material row visible. */
export function hasMaterialData(row: { code?: string; desc?: string; uom?: string; qty?: string; equipmentNo?: string; materialType?: string; remarks?: string }): boolean {
  return [row.code, row.desc, row.uom, row.qty, row.equipmentNo, row.materialType, row.remarks]
    .some(value => Boolean(value?.trim()));
}