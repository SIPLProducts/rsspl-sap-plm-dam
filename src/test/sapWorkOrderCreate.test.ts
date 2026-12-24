import { describe, expect, it } from 'vitest';
import {
  buildCreateWorkOrderPayload,
  extractCreatedWorkOrderNumber,
  getConfiguredWorkOrderFields,
  getSapCreateWorkOrderBusinessResult,
} from '@/lib/sapWorkOrderCreate';

const configuredPayload = {
  AUFNR: '', AUART: 'ZM01', KTEXT: 'Maintenance Test', PRIOK: '1', QMNUM: '',
  TPLNR: '3750-BOILR1', EQUNR: '100000010', INGPR: 'OPR', IWERK: '3750',
  ANLZU: '', GEWRK: 3750, VAPLZ: '3750EL', VAWRK: '3750', ILART: '001',
  SWERK: '3750', GSTRP: '20260928', GLTRP: '20260929', KOSTL: '3750301100',
  BUKRS: '3116', GSUZP: '',
  OPERATIONS: [{
    LARNT: '', ARBPL: '3750EL', WERKS: '3750', STEUS: 'PM01',
    LTXA1: 'ISOLATE AND REPLACE BEARING', ANZZL: 2, ARBEH: 'H', ACTIVITY: '10',
    WORKHOURS: 8, DAUNO: 8, VSTTXT: '', RUECK: '', OFMNW: 0,
  }],
  COMPONENTS: [{
    ITEMNO: '10', MATNR: '500000450', LGORT: '', MENGE: 1, PRODUCTTYPE: '',
    ITEM_CAT: 'L', MATXT: 'Cuplock Verticle 2.5Mtr Cuplock', EINHEIT: 'NOS', BDTER: '20260929',
  }],
};

const config = { bodyTemplate: JSON.stringify(configuredPayload), bodyRootKey: '' };

describe('Create Work Order SAP contract', () => {
  it('derives every visible field from configuration and appends unmapped response keys', () => {
    const fields = getConfiguredWorkOrderFields({ fields: [
      { sapParameter: 'AUART', uiFieldName: 'Order Type', dataType: 'String', required: true },
      { sapParameter: 'OPERATIONS[].ARBPL', uiFieldName: 'Operation Work Center', dataType: 'String', required: true },
      { sapParameter: 'COMPONENTS[].ITEM_CAT', uiFieldName: 'Item Category', dataType: 'String', required: false },
    ] }, configuredPayload);

    expect(fields.find(field => field.path === 'AUART')).toMatchObject({ label: 'Order Type', required: true, section: 'header' });
    expect(fields.find(field => field.path === 'KOSTL')).toMatchObject({ key: 'KOSTL', section: 'header' });
    expect(fields.find(field => field.path === 'OPERATIONS[].OFMNW')).toMatchObject({ key: 'OFMNW', section: 'operations' });
    expect(fields.find(field => field.path === 'COMPONENTS[].BDTER')).toMatchObject({ key: 'BDTER', section: 'components' });
    expect(fields).toHaveLength(42);
  });

  it('submits edits made to dynamically configured fields', () => {
    const edited = structuredClone(configuredPayload);
    edited.KOSTL = 'NEW-COST';
    edited.OPERATIONS[0].OFMNW = 4;
    edited.COMPONENTS[0].BDTER = '20261005';
    const payload = buildCreateWorkOrderPayload(config, { ConfiguredPayload: edited });

    expect(payload.KOSTL).toBe('NEW-COST');
    expect(payload.OPERATIONS[0].OFMNW).toBe(4);
    expect(payload.COMPONENTS[0].BDTER).toBe('20261005');
  });

  it('preserves every configured header key and overlays visible form values', () => {
    const payload = buildCreateWorkOrderPayload(config, {
      OrderNumber: '', OrderType: 'PM02', Description: 'Edited order', Priority: '2',
      NotificationNumber: '110000000038', FunctionalLocation: '3750-NEW', Equipment: '100000011',
      PlannerGroup: 'MEH', PlanningPlant: '3000', WorkCenter: '3000ME',
      MaintenanceActivityType: '002', StartDate: '2026-10-01', EndDate: '2026-10-02',
      Operations: [], Components: [],
    });

    expect(Object.keys(payload).filter(key => !['OPERATIONS', 'COMPONENTS'].includes(key)))
      .toEqual([...Object.keys(configuredPayload).filter(key => !['OPERATIONS', 'COMPONENTS'].includes(key)), 'ZUSER_ID']);
    expect(payload).toMatchObject({
      AUART: 'PM02', KTEXT: 'Edited order', PRIOK: '2', QMNUM: '110000000038',
      TPLNR: '3750-NEW', EQUNR: '100000011', INGPR: 'MEH', IWERK: '3000',
      VAPLZ: '3000ME', ILART: '002', GSTRP: '20261001', GLTRP: '20261002',
      ANLZU: '', GEWRK: 3750, VAWRK: '3750', SWERK: '3750',
      KOSTL: '3750301100', BUKRS: '3116', GSUZP: '',
    });
  });

  it('maps every visible operation and component row while preserving SAP-only fields', () => {
    const payload = buildCreateWorkOrderPayload(config, {
      Operations: [
        { OperationNumber: '20', OperationText: 'Inspect motor', ActivityType: '003', WorkHours: 2.5, NumberOfPersons: 3, Unit: 'HR' },
        { OperationNumber: '30', OperationText: 'Test motor', ActivityType: '004', WorkHours: 1, NumberOfPersons: 1, Unit: 'HR' },
      ],
      Components: [
        { ItemNumber: '20', ComponentNumber: 'MAT-2', Description: 'Bearing', Quantity: 2, Unit: 'NOS', ProductType: '1', StorageLocation: '0001' },
        { ItemNumber: '30', ComponentNumber: 'MAT-3', Description: 'Seal', Quantity: 1, Unit: 'NOS', ProductType: '2', StorageLocation: '0002' },
      ],
    });

    expect(payload.OPERATIONS).toHaveLength(2);
    expect(payload.OPERATIONS[0]).toMatchObject({ ACTIVITY: '20', LTXA1: 'Inspect motor', LARNT: '003', WORKHOURS: 2.5, ANZZL: 3, ARBEH: 'HR', ARBPL: '3750EL', WERKS: '3750', STEUS: 'PM01', DAUNO: 8, VSTTXT: '', RUECK: '', OFMNW: 0 });
    expect(payload.OPERATIONS[1]).toMatchObject({ ACTIVITY: '30', LTXA1: 'Test motor', ARBPL: '3750EL', STEUS: 'PM01' });
    expect(payload.COMPONENTS).toHaveLength(2);
    expect(payload.COMPONENTS[0]).toMatchObject({ ITEMNO: '20', MATNR: 'MAT-2', MATXT: 'Bearing', MENGE: 2, EINHEIT: 'NOS', PRODUCTTYPE: '1', LGORT: '0001', ITEM_CAT: 'L', BDTER: '20260929' });
    expect(payload.COMPONENTS[1]).toMatchObject({ ITEMNO: '30', MATNR: 'MAT-3', ITEM_CAT: 'L', BDTER: '20260929' });
  });

  it('uses all response rows and extracts the created order number', () => {
    const response = [
      { MSGTXT: 'Calculation executed', NUMBER: '200', STATUS: 'TRUE' },
      { MSGTXT: 'Order  was saved with number 210000000018 and notification 110000000038', NUMBER: '200', STATUS: 'TRUE' },
      { MSGTXT: 'BAPI control was ended', NUMBER: '200', STATUS: 'TRUE' },
    ];

    expect(getSapCreateWorkOrderBusinessResult(response)).toEqual({
      message: 'Order  was saved with number 210000000018 and notification 110000000038',
      number: '200', status: 'TRUE', failed: false, success: true,
    });
    expect(extractCreatedWorkOrderNumber(response)).toBe('210000000018');
  });

  it('surfaces a failure from any response row, including a wrapped proxy body', () => {
    const response = { body: JSON.stringify([
      { MSGTXT: 'Calculation executed', NUMBER: '200', STATUS: 'TRUE' },
      { MSGTXT: 'Order creation failed: invalid plant', NUMBER: '400', STATUS: 'FALSE' },
    ]) };

    expect(getSapCreateWorkOrderBusinessResult(response)).toMatchObject({
      message: 'Order creation failed: invalid plant', number: '400', status: 'FALSE', failed: true, success: false,
    });
  });
});