import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { buildConfirmationDetailPayload, parseConfirmationDetail, pickConfirmationDetailConfig } from '@/lib/sapOrderConfirmation';

const tpl = JSON.stringify({ action: 'FETCH_CONFIRMATION_DETAIL', order: '210000000341', operation: '0010', counter: '1', cancel: '' });
const sample = {
  action: 'FETCH_CONFIRMATION_DETAIL', order: '210000000341', orderDescription: 'test for confirmation',
  operationDetails: [{
    headerData: { order: '210000000341', orderDescription: 'test for confirmation', operation: '0010', operationShortText: 'test for confirmation', systemStatus: 'CNF JBFI ORSP REL' },
    confirmationInput: { confirmationNumber: 136301, confirmationCounter: 1, cancellationCounter: 0, workCenter: '3750EL', plant: '3750', actualWork: 0, unit: 'HR', finalConfirmation: 'X', noRemainingWork: 'X', clearOpenReservations: 'X', postingDate: '2026-11-26', workStartDate: '2026-11-26', workStartTime: '00:00:00', workFinishDate: '2026-11-26', workFinishTime: '14:53:52', forecastEndDate: '0000-00-00', forecastEndTime: '00:00:00' },
    totalConfirmationData: { cumulativeActualWorkUnit: 'HR', actualStartDate: '20261126', actualStartTime: '145352', actualEndDate: '20261126', actualEndTime: '150740' },
  }],
};

describe('Actual Data confirmation detail', () => {
  it('sends cancel blank from Display with the selected order/operation/counter', () => {
    expect(buildConfirmationDetailPayload({ bodyTemplate: tpl }, { order: '210000000341', operation: '10', counter: '1' }))
      .toEqual({ action: 'FETCH_CONFIRMATION_DETAIL', order: '210000000341', operation: '0010', counter: '1', cancel: '' });
  });
  it('maps the sample reply', () => {
    const { detail } = parseConfirmationDetail(sample, '0010');
    expect(detail).toMatchObject({ confirmationNumber: '136301', confirmationCounter: '1', workCenter: '3750EL', plant: '3750', postingDate: '26.11.2026', workFinishTime: '14:53:52', finalConfirmation: true, noRemainingWork: true, systemStatus: 'CNF JBFI ORSP REL', actualStartDate: '26.11.2026', actualEndTime: '15:07:40', forecastEndDate: '0000-00-00', forecastEndTime: '00:00:00' });
  });
  it('converts real Forecast End dates and still blanks other zero dates', () => {
    const row = sample.operationDetails[0];
    const { detail } = parseConfirmationDetail({ ...sample, operationDetails: [{ ...row, confirmationInput: { ...row.confirmationInput, forecastEndDate: '2026-12-28', workStartDate: '0000-00-00' } }] }, '0010');
    expect(detail).toMatchObject({ forecastEndDate: '28.12.2026', workStartDate: '', workStartTime: '' });
  });
  it('is picked by template action, not name', () => {
    const c: any = { status: 'Active', method: 'PUT', endpointPath: '/dam/iw41/confirmation?sap-client=300', name: 'Anything', bodyTemplate: tpl };
    expect(pickConfirmationDetailConfig([{ ...c, bodyTemplate: '{"ACTION":"FETCH_DISPLAY"}' }, c])).toBe(c);
  });
  it('maps SAP underscore Forecast End keys without blanking the zero date or 24-hour time', () => {
    const row = sample.operationDetails[0];
    const { forecastEndDate, forecastEndTime, ...input } = row.confirmationInput;
    const { detail } = parseConfirmationDetail({ ...sample, operationDetails: [{ ...row, confirmationInput: {
      ...input, FORECAST_END_DATE: '0000-00-00', FORECAST_END_TIME: '24:00:00', workStartDate: '0000-00-00',
    } }] }, '0010');
    expect(detail).toMatchObject({ forecastEndDate: '0000-00-00', forecastEndTime: '24:00:00', workStartDate: '', workStartTime: '' });
  });
  it('maps real SAP underscore Forecast End dates and keeps each operation isolated', () => {
    const row = sample.operationDetails[0];
    const { forecastEndDate, forecastEndTime, ...input } = row.confirmationInput;
    const { detail } = parseConfirmationDetail({ ...sample, operationDetails: [row, {
      ...row, headerData: { ...row.headerData, operation: '0030' }, confirmationInput: {
        ...input, FORECAST_END_DATE: '2026-12-28', FORECAST_END_TIME: '17:45:09',
      },
    }] }, '0030');
    expect(detail).toMatchObject({ operation: '0030', forecastEndDate: '28.12.2026', forecastEndTime: '17:45:09' });
  });
  it('preserves camel-case Forecast End precedence, including explicit blanks', () => {
    const row = sample.operationDetails[0];
    const input = { ...row.confirmationInput, FORECAST_END_DATE: '2026-12-28', FORECAST_END_TIME: '24:00:00' };
    expect(parseConfirmationDetail({ ...sample, operationDetails: [{ ...row, confirmationInput: input }] }, '0010').detail)
      .toMatchObject({ forecastEndDate: '0000-00-00', forecastEndTime: '00:00:00' });
    expect(parseConfirmationDetail({ ...sample, operationDetails: [{ ...row, confirmationInput: {
      ...input, forecastEndDate: '', forecastEndTime: '',
    } }] }, '0010').detail).toMatchObject({ forecastEndDate: '', forecastEndTime: '' });
  });
});
