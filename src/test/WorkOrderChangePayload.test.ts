import { describe, it, expect } from 'vitest';
import { buildChangeWorkOrderPayload, selectChangeWorkOrderConfig } from '@/lib/sapWorkOrderChange';
import { normalizeWorkOrderRows } from '@/lib/sapWorkOrders';

// Saved Change Work Order template (blank defaults, e.g. anzzl: 0) and SAP's live reply for order 210000000295.
const template = "[{\"number\":\"\",\"text\":\"\",\"plngrp\":\"\",\"mwrk_cent\":\"\",\"plant\":\"\",\"priok\":\"\",\"equipmet\":\"\",\"funct_loc\":\"\",\"ilart\":\"\",\"gstrp\":\"\",\"gltrp\":\"\",\"kostl\":\"\",\"bukrs\":\"\",\"wek_centr\":\"\",\"oprttext\":\"\",\"nmbrper\":0,\"unit_work\":\"\",\"arbei\":0,\"arbeh\":\"\",\"anzzl\":0,\"indet\":\"\",\"dauno\":0,\"daune\":\"\",\"larnt\":\"\",\"steus\":\"\",\"activity\":\"\",\"op_werks\":\"\",\"vsttxt\":\"\",\"rueck\":0,\"ofmnw\":0,\"itemno\":\"\",\"material\":\"\",\"req_quan\":0,\"str_loc\":\"\",\"comp_werks\":\"\",\"item_cat\":\"\",\"matxt\":\"\",\"einheit\":\"\",\"producttype\":\"\",\"bdter\":\"0000-00-00\",\"audisp\":\"\"}]";
const liveReply = "[{\"TXT04\":\"CRTD PRC CSER SSAP MANC\",\"STATUS\":\"Created Pre-costed Error in cost calculation Object created Mat.availability not checked\",\"AUFNR\":\"210000000295\",\"AUART\":\"ZM01\",\"KTEXT\":\"TEIWE 123\",\"PRIOK\":\"\",\"QMNUM\":\"110000000586\",\"TPLNR\":\"\",\"EQUNR\":\"100000073\",\"INGPR\":\"OPR\",\"IWERK\":\"3750\",\"ANLZU\":\"\",\"GEWRK\":3750,\"VAPLZ\":\"3750OP\",\"VAWRK\":\"3750\",\"ILART\":\"001\",\"LARNT\":\"001\",\"SWERK\":\"3750\",\"KOSTL\":\"3750301300\",\"BUKRS\":\"3116\",\"GSTRP\":\"2026-10-29\",\"GLTRP\":\"2026-10-29\",\"GSUZP\":0,\"OPERATIONS\":[{\"LARNT\":\"\",\"ARBPL\":\"3750EL\",\"WERKS\":\"3750\",\"STEUS\":\"PM01\",\"LTXA1\":\"TRR\",\"ANZZL\":2,\"ARBEH\":\"H\",\"ACTIVITY\":\"10\",\"WORKHOURS\":0,\"VSTTXT\":\"\",\"RUECK\":0,\"OFMNW\":0,\"DAUNO\":0,\"DAUNORE\":\"\",\"CALC_KEY\":\"\"}],\"COMPONENTS\":[{\"ITEMNO\":\"10\",\"ACTIVITY\":\"10\",\"MATNR\":\"500000450\",\"LGORT\":\"\",\"MENGE\":1.000,\"PRODUCTTYPE\":\"\",\"ITEM_CAT\":\"L\",\"MATXT\":\"Cuplock Verticle 2.5Mtr Cuplock Std 40NB\",\"EINHEIT\":\"NOS\",\"BDTER\":\"0000-00-00\",\"SPECIAL_STOCK\":\"\",\"PLANT\":\"\"}]}]";
// The body that saved successfully from Postman.
const postman = [{"number": "210000000295", "text": "TEIWE 123", "plngrp": "OPR", "mwrk_cent": "3750OP", "plant": "3750", "priok": "3", "equipmet": "100000073", "funct_loc": "", "ilart": "001", "gstrp": "20261029", "gltrp": "20261029", "kostl": "3750301300", "bukrs": "3116", "wek_centr": "3750EL", "oprttext": "TRR", "nmbrper": 2, "unit_work": "H", "arbei": 0, "arbeh": "H", "anzzl": 2, "indet": "", "dauno": 0, "daune": "", "larnt": "", "steus": "PM01", "activity": "10", "op_werks": "3750", "vsttxt": "", "rueck": 0, "ofmnw": 0, "itemno": "10", "material": "500000450", "req_quan": 1, "str_loc": "", "comp_werks": "", "item_cat": "L", "matxt": "Cuplock Verticle 2.5Mtr Cuplock Std 40NB", "einheit": "NOS", "producttype": "", "bdter": "0000-00-00", "audisp": ""}];

const config = { bodyTemplate: template, bodyRootKey: '' };

const editScreenSave = () => {
  const [sapRow] = normalizeWorkOrderRows(liveReply) as any[];
  const sap = sapRow.SapResponse;
  const form = { OrderNumber: sapRow.OrderNumber, Description: sapRow.Description, Priority: sapRow.Priority,
    PlanningPlant: sapRow.PlanningPlant, PlannerGroup: sapRow.PlannerGroup, WorkCenter: String(sap.VAPLZ),
    FunctionalLocation: sapRow.FunctionalLocation, Equipment: sapRow.Equipment, StartDate: sapRow.StartDate,
    EndDate: sapRow.EndDate, MaintenanceActivityType: String(sap.ILART) };
  // Load step, as the Edit screen does it.
  const [hydrated] = buildChangeWorkOrderPayload(config, { ...form, ConfiguredPayload: {}, SapResponse: sap,
    Operations: sapRow.Operations, Components: sapRow.Components }) as any[];
  // Save step, as the Save button does it.
  return buildChangeWorkOrderPayload(config, { ...form, ConfiguredPayload: hydrated, SapResponse: hydrated,
    Operations: sapRow.Operations, Components: sapRow.Components });
};

describe('Change Work Order payload', () => {
  it('preserves the Postman fields and adds current user attribution for order 210000000295', () => {
    expect(editScreenSave()).toEqual(postman.map(row => ({ ...row, ZUSER_ID: '' })));
  });

  it('uses SAP capacity 2, not the template default 0', () => {
    const [row] = editScreenSave() as any[];
    expect(row.anzzl).toBe(2);
  });

  it('a blank template default passed as configured never beats the live SAP value', () => {
    const [sapRow] = normalizeWorkOrderRows(liveReply) as any[];
    const [row] = buildChangeWorkOrderPayload(config, { ConfiguredPayload: JSON.parse(template)[0],
      SapResponse: sapRow.SapResponse, Operations: sapRow.Operations, Components: sapRow.Components }) as any[];
    expect(row.anzzl).toBe(2);
  });

  it('a real edited value still wins over SAP', () => {
    const [sapRow] = normalizeWorkOrderRows(liveReply) as any[];
    const [row] = buildChangeWorkOrderPayload(config, { ConfiguredPayload: { anzzl: 3 },
      SapResponse: sapRow.SapResponse, Operations: sapRow.Operations, Components: sapRow.Components }) as any[];
    expect(row.anzzl).toBe(3);
  });
});

describe('Change Work Order API selection', () => {
  const put = (name: string, bodyTemplate: string) => ({ id: name, name, method: 'PUT', status: 'Active',
    endpointPath: '/dam/workorder/order?sap-client=300', bodyTemplate, bodyRootKey: '' }) as any;
  const tech = put('Technical Completion ', '{"TECHCOMPLETED":{"AUFNR":"210000000201"}}');
  const cancel = put('Cancel Business Complete ', '{"CANCELBUSINESSCOMPLETED":{"AUFNR":"210000000201"}}');
  const change = put('Change Work Order', template);

  it('picks Change Work Order even when Technical Completion is listed first', () => {
    expect(selectChangeWorkOrderConfig([tech, cancel, change])?.name).toBe('Change Work Order');
  });

  it('never falls back to Technical Completion or Cancel Business Complete', () => {
    expect(selectChangeWorkOrderConfig([tech, cancel])).toBeUndefined();
  });
});
