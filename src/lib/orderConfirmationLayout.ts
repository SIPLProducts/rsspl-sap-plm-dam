// SAP IW41-style placement of configured Order Confirmation fields (presentation only).
export type OcSection = 'order' | 'confirmation' | 'indicators' | 'dates' | 'text' | 'additional';

const SECTION_BY_KEY: Record<string, OcSection> = {
  AUFNRD: 'order', AUFNR: 'order', VORNR: 'order', RUECK: 'order',
  WORK_CNTR: 'confirmation', ARBPL: 'confirmation', PLANT: 'confirmation', WERKS: 'confirmation',
  PERS_NO: 'confirmation', PERNR: 'confirmation', POSTG_DATE: 'confirmation', BUDAT: 'confirmation',
  ACT_WORK: 'confirmation', ISMNW: 'confirmation', UN_WORK: 'confirmation', ISMNE: 'confirmation',
  OFMNW_2: 'confirmation', OFMNW: 'confirmation', OFMNU: 'confirmation', BEMOT: 'confirmation',
  LEARR: 'confirmation', GRUND: 'confirmation',
  AUERU: 'indicators', LEKNW: 'indicators', AUSOR: 'indicators',
  ISDD: 'dates', ISDZ: 'dates', IEDD: 'dates', IEDZ: 'dates',
  LTXA1: 'text',
};

/** Unit partner shown beside a value box (value key -> unit key). */
export const UNIT_PARTNER: Record<string, string> = { ACT_WORK: 'UN_WORK', ISMNW: 'ISMNE', OFMNW_2: 'OFMNU', OFMNW: 'OFMNU' };

export const ocSectionOf = (key: string): OcSection => SECTION_BY_KEY[key.trim().toUpperCase()] || 'additional';

export const groupOrderConfirmationFields = <T extends { sapParameter?: string }>(fields: T[]) => {
  const groups: Record<OcSection, T[]> = { order: [], confirmation: [], indicators: [], dates: [], text: [], additional: [] };
  fields.forEach(f => groups[ocSectionOf(String(f.sapParameter || ''))].push(f));
  return groups;
};
