import { describe, expect, it } from 'vitest';
import { groupFor, isBreakdownDuration, isHiddenHeaderField, isMalfunctionEndDate, orderedMalfunctionFields, screenValues, visibleFields } from '@/lib/notificationFieldGroups';

const field = (key: string, label: string) => ({ key, label, node: null as never });

describe('Notification field placement', () => {
  it('hides the separate Start of Malfunction Time box', () => {
    expect(isHiddenHeaderField(field('STRMLFNTIME', 'Start of Malfunction Time'))).toBe(true);
    expect(isHiddenHeaderField(field('ENDMLFNTIME', 'End of Malfunction Time'))).toBe(false);
  });
  it('matches duration by configured key or label without matching its unit', () => {
    expect(isBreakdownDuration(field('downtime', 'Custom label'))).toBe(true);
    expect(isBreakdownDuration(field('ZZ_DURATION', 'Breakdown Duration'))).toBe(true);
    expect(isBreakdownDuration(field('DOWNTIME_UNIT', 'Breakdown Duration Unit'))).toBe(false);
  });
  it('groups the configured Effect field with the other effect fields', () => {
    expect(groupFor(field('EFFECT', 'Effect'))).toBe('effect');
    expect(groupFor(field('ENDMLFNDATE', 'End of Malfunction Date'))).toBe('malfunction');
    expect(groupFor(field('LONG_TEXT', 'Long Text'))).toBe('longText');
  });

  it('recognises the End of Malfunction Date box from either configured key or its label', () => {
    for (const candidate of [field('ENDMLFNDATE', 'End of Malfunction Date'), field('ENDMLFENDATE', 'ENDMLFENDATE'), field('ZZ_DATE', 'End of Malfunction Date')]) {
      expect(isMalfunctionEndDate(candidate)).toBe(true);
    }
    expect(isMalfunctionEndDate(field('ENDMLFNTIME', 'End of Malfunction Time'))).toBe(false);
    expect(isMalfunctionEndDate(field('AUSVN', 'Malfunction Start Date'))).toBe(false);
  });

  it('places effect fields directly after the End of Malfunction Date box', () => {
    const ordered = orderedMalfunctionFields([
      field('ENDMLFENDATE', 'End of Malfunction Date'),
      field('STRMLFNTIME', 'Start of Malfunction Time'),
      field('ENDMLFNTIME', 'End of Malfunction Time'),
      field('DOWNTIME', 'Breakdown Duration'),
      field('ENDMLFNDATE', 'End of Malfunction Date'),
      field('EFFECT', 'Effect'),
    ]).map(item => item.key);
    expect(ordered).toEqual(['ENDMLFENDATE', 'ENDMLFNTIME', 'DOWNTIME', 'ENDMLFNDATE', 'EFFECT']);
  });

  it('still shows effect fields when no End of Malfunction Date box exists', () => {
    const ordered = orderedMalfunctionFields([field('DOWNTIME', 'Breakdown Duration'), field('EFFECT', 'Effect')]).map(item => item.key);
    expect(ordered).toEqual(['DOWNTIME', 'EFFECT']);
  });

  it('keeps hidden and unrelated fields out of the section', () => {
    const ordered = orderedMalfunctionFields([
      field('EFFECT', 'Effect'),
      field('ENDMLFNDATE', 'End of Malfunction Date'),
      field('USER_RESPONSIBLE', 'User Responsible'),
      field('COST_CENTER', 'Cost Center'),
    ]).map(item => item.key);
    expect(ordered).toEqual(['ENDMLFNDATE', 'EFFECT']);
    expect(visibleFields([field('EFFECT', 'Effect'), field('PRIOK', 'Priority')], 'effect').map(item => item.key)).toEqual(['EFFECT']);
  });

  it('reports an empty box as empty instead of falling back to a saved sample', () => {
    const rendered = [field('EFFECT', 'Effect')];
    expect(screenValues(rendered, {})).toEqual({ EFFECT: '' });
    expect(screenValues(rendered, { EFFECT: ' 3 ' })).toEqual({ EFFECT: ' 3 ' });
  });

  it('hides the malfunction functional location and equipment boxes under any configured spelling', () => {
    for (const candidate of [
      field('MALFUNCTION_TPLNR', 'MALFUNCTION_TPLNR'),
      field('MALFUNCTIONTPLNR', 'Malfunction Functional Location'),
      field('ZZ_MFLLOC', 'Malfunction Functional Location'),
      field('MALFUNCTION_EQUIPMENT', 'MALFUNCTION_EQUIPMENT'),
      field('MALFUNCTIONEQUIPMENT', 'Malfunction Equipment'),
      field('ZZ_MFLEQUIP', 'Malfunction Equipment'),
    ]) expect(isHiddenHeaderField(candidate)).toBe(true);
    for (const candidate of [field('TPLNR', 'Functional Location'), field('EQUNR', 'Equipment'), field('EFFECT', 'Effect')]) {
      expect(isHiddenHeaderField(candidate)).toBe(false);
    }
  });

  it('drops the malfunction location and equipment boxes from the section without reordering the rest', () => {
    const ordered = orderedMalfunctionFields([
      field('AUSVN', 'Malfunction Start Date'),
      field('MALFUNCTION_TPLNR', 'MALFUNCTION_TPLNR'),
      field('ENDMLFNTIME', 'End of Malfunction Time'),
      field('MALFUNCTION_EQUIPMENT', 'MALFUNCTION_EQUIPMENT'),
      field('STRMLFNTIME', 'Start of Malfunction Time'),
    ]).map(item => item.key);
    expect(ordered).toEqual(['AUSVN', 'ENDMLFNTIME']);
  });
});

import { malfunctionEndValues } from '@/lib/notificationFieldGroups';
describe('malfunctionEndValues', () => {
  it('reads end date/time from whichever configured key holds them', () => {
    expect(malfunctionEndValues({ AUSBS: '2026-11-13', AUZTB: '14:48:01' })).toEqual({ endDate: '2026-11-13', endTime: '14:48:01' });
    expect(malfunctionEndValues({ ENDMLFNDATE: '', ENDMLFENDATE: '20261115', ENDMLFNTIME: '123000' })).toEqual({ endDate: '20261115', endTime: '123000' });
  });
  it('returns blanks when the end boxes are empty', () => {
    expect(malfunctionEndValues({ ENDMLFNDATE: '' })).toEqual({ endDate: '', endTime: '' });
  });
});
