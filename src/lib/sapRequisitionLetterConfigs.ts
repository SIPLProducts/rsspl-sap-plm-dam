// Default API Settings entries for the Requisition Letter (RL) SAP APIs.
// Bodies mirror the supplied API document; passwords are entered by the user.
const RL_PATH = '/dam_form_apis/req_letter/rgp?sap-client=300';
const RL_REPORT_PATH = '/dam_form_apis/rl_report/report?sap-client=300';
const RL_USER = 'SARVIINFO4';

const items = (secondQty: number) => [
  { MAT_CODE: '', MAT_DESC: 'Mat1', EQUIPMENT_NO: '', MATERIAL_TYPE: '', UOM: 'EA', QTY: 2 },
  { MAT_CODE: '', MAT_DESC: 'Mat2', EQUIPMENT_NO: '', MATERIAL_TYPE: '', UOM: 'NOS', QTY: secondQty },
];

const header = {
  GP_TYPE: 'RGP', PLANT: '1083', DEPARTMENT: 'Electrical', MNTNCE_ORDER: '', PURCHASE_ORDER: '',
  PURPOSE: 'Test', SEND_ADDRESS: 'To Address', VEHICLE_NO: 'TS09AB1234', RETURN_DATE: '20260901', REMARKS: '',
};

const make = (id: string, name: string, description: string, method: string, endpointPath: string, body: unknown) => ({
  id, name, description, module: 'Requisition Letter', baseUrl: '', endpointPath, method,
  authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
  status: 'Active' as const, username: RL_USER, password: '', connectionModeUrl: '', connectionModePassword: '',
  fields: [],
  bodyTemplate: body === undefined ? '' : JSON.stringify(body, null, 2),
  bodyRootKey: '',
});

export const REQUISITION_LETTER_CONFIGS = [
  make('rl-create', 'RL Create', 'Create a Requisition Letter', 'POST', RL_PATH, { ACTION: 'CREATE', WEB_USER: '2000', ...header, ITEMS: items(2) }),
  make('rl-approve', 'RL Approve', 'Approve a Requisition Letter', 'POST', RL_PATH, { ACTION: 'APPROVE', RL_NO: '', WEB_USER: '', REMARKS: '' }),
  make('rl-reject', 'RL Reject', 'Reject a Requisition Letter', 'POST', RL_PATH, { ACTION: 'REJECT', RL_NO: '', WEB_USER: '', REJECTION_REMARKS: '' }),
  make('rl-revoke', 'RL Revoke', 'Revoke a Requisition Letter action', 'POST', RL_PATH, { ACTION: 'REVOKE', RL_NO: '', WEB_USER: '', REMARKS: '' }),
  make('rl-change', 'RL Change', 'Change a Requisition Letter', 'POST', RL_PATH, { RL_NO: '1000000003', ...header, PURPOSE: 'Test Purpose', ITEMS: items(4) }),
  make('rl-display', 'RL Display', 'Display Requisition Letters', 'GET', RL_PATH, { WEB_USER: '2001' }),
  make('rl-report', 'RL Report', 'Requisition Letter report', 'POST', RL_REPORT_PATH, {
    PLANT: [{ LOW: '3750', HIGH: '' }], PASS_DATE: [{ LOW: '', HIGH: '' }],
    DEPARTMENT: [{ LOW: 'Electrical', HIGH: '' }], MNTNCE_ORDER: [], PURCHASE_ORDER: [],
  }),
];

/** RL configs not yet present (matched by exact name) — never overwrites user edits. */
export const missingRequisitionLetterConfigs = (existing: Array<{ name: string }>) =>
  REQUISITION_LETTER_CONFIGS.filter(cfg => !existing.some(e => e.name.trim().toLowerCase() === cfg.name.toLowerCase()));
