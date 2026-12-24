import { describe, expect, it } from 'vitest';
import { buildChangeWorkOrderPayload } from '@/lib/sapWorkOrderChange';

const template = [{
  number: '', text: '', plngrp: '', mwrk_cent: '', plant: '', priok: '', equipmet: '', funct_loc: '', ilart: '',
  gstrp: '', gltrp: '', kostl: '', bukrs: '', wek_centr: '', oprttext: '', nmbrper: 0, unit_work: '', arbei: 0,
  arbeh: '', anzzl: 0, steus: '', activity: '', material: '', req_quan: 0,
}];
const config = { bodyTemplate: JSON.stringify(template), bodyRootKey: '' };
const live = {
  number: '210000000295', text: 'TEIWE 1234', plngrp: 'OPR', mwrk_cent: '3750OP', plant: '3750', priok: '3',
  equipmet: '100000073', steus: 'PM01', nmbrper: 2, anzzl: 2, wek_centr: '3750EL', material: '500000450', req_quan: 1,
};
const build = (edits?: Parameters<typeof buildChangeWorkOrderPayload>[1]['Edits']) =>
  (buildChangeWorkOrderPayload(config, { ConfiguredPayload: live, SapResponse: live, Edits: edits }) as Record<string, unknown>[])[0];

describe('Change Work Order sends Edit-screen changes', () => {
  it('sends the edited Description (KTEXT) as text', () => {
    expect(build({ header: { KTEXT: 'TEIWE EDITED' } }).text).toBe('TEIWE EDITED');
  });
  it('sends the edited Planner Group (INGPR) as plngrp', () => {
    expect(build({ header: { INGPR: 'ELE' } }).plngrp).toBe('ELE');
  });
  it('sends the edited Control key (STEUS) as steus', () => {
    expect(build({ header: { STEUS: 'PM02' } }).steus).toBe('PM02');
  });
  it('sends the edited Number of persons (ANZZL) as numeric nmbrper and anzzl', () => {
    const row = build({ operations: { ANZZL: '3' } });
    expect(row.nmbrper).toBe(3);
    expect(row.anzzl).toBe(3);
  });
  it('keeps live values for untouched fields and adds only user attribution', () => {
    const row = build({ header: { KTEXT: 'TEIWE EDITED', UNKNOWN_FIELD: 'x' } });
    expect(row.plngrp).toBe('OPR');
    expect(row.steus).toBe('PM01');
    expect(row.mwrk_cent).toBe('3750OP');
    expect(Object.keys(row).sort()).toEqual([...Object.keys(template[0]), 'ZUSER_ID'].sort());
  });
});
