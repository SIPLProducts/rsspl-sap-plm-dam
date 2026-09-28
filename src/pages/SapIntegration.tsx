import { useState, useEffect } from 'react';
import {
  Globe, Plus, Pencil, Play, Trash2, ArrowLeft, Save, ChevronDown,
  Copy, Eye, EyeOff, Send, Loader2, CheckCircle2, XCircle, Server, Network, Search,
} from 'lucide-react';
import { SapSystemsTab } from '@/components/sap/SapSystemsTab';
import { MiddlewareTab } from '@/components/sap/MiddlewareTab';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import { callChangeNotification, getSapBusinessResult } from '@/lib/sapNotificationChange';
import { CHANGE_EQUIPMENT_SAMPLE_PAYLOAD, callChangeEquipment, getSapEquipmentBusinessResult, normalizeChangeEquipmentPayload } from '@/lib/sapEquipmentChange';
import { CREATE_EQUIPMENT_FIELDS, CREATE_EQUIPMENT_SAMPLE_PAYLOAD, CREATE_EQUIPMENT_SAMPLE_RESPONSE } from '@/lib/sapEquipmentCreate';
import { CREATE_WORK_ORDER_SAMPLE_RESPONSE, callCreateWorkOrder, getSapCreateWorkOrderBusinessResult, loadCreateWorkOrderTemplate, normalizeCreateWorkOrderPayload, saveCreateWorkOrderTemplate } from '@/lib/sapWorkOrderCreate';
import { CHANGE_WORK_ORDER_SAMPLE_PAYLOAD, callChangeWorkOrder, formatChangeWorkOrderSuccessMessage, getSapWorkOrderBusinessResult, normalizeChangeWorkOrderPayload } from '@/lib/sapWorkOrderChange';
import { ORDER_CONFIRMATION_FETCH_SAMPLE_PAYLOAD, ORDER_CONFIRMATION_FETCH_SAMPLE_RESPONSE, ORDER_CONFIRMATION_SAMPLE_PAYLOAD, callOrderConfirmation, callOrderConfirmationDetails, formatOrderConfirmationSuccessMessage, getSapOrderConfirmationBusinessResult, normalizeOrderConfirmationFetchPayload, normalizeOrderConfirmationPayload } from '@/lib/sapOrderConfirmation';
import { CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD, CREATE_FUNCTIONAL_LOCATION_SAMPLE_RESPONSE, callCreateFunctionalLocation, getCreateFunctionalLocationBusinessResult, normalizeCreateFunctionalLocationPayload } from '@/lib/sapFunctionalLocationCreate';
import { CHANGE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD, CHANGE_FUNCTIONAL_LOCATION_SAMPLE_RESPONSE, callChangeFunctionalLocation, getSapFunctionalLocationChangeBusinessResult, normalizeChangeFunctionalLocationPayload } from '@/lib/sapFunctionalLocationChange';
import { DISPLAY_FUNCTIONAL_LOCATION_SAMPLE_RESPONSE } from '@/lib/sapFunctionalLocations';
import { DISPLAY_WORK_CENTER_SAMPLE_RESPONSE } from '@/lib/sapWorkCenter';
import { CHANGE_WORK_CENTER_SAMPLE_PAYLOAD, CHANGE_WORK_CENTER_SAMPLE_RESPONSE } from '@/lib/sapWorkCenterChange';
import { DISPLAY_CLASS_MASTER_SAMPLE_PAYLOAD, DISPLAY_CLASS_MASTER_SAMPLE_RESPONSE } from '@/lib/sapClassMaster';
import { CREATE_CLASS_MASTER_SAMPLE_PAYLOAD, CREATE_CLASS_MASTER_SAMPLE_RESPONSE } from '@/lib/sapClassMasterCreate';
import { CHANGE_CLASS_MASTER_SAMPLE_PAYLOAD, CHANGE_CLASS_MASTER_SAMPLE_RESPONSE } from '@/lib/sapClassMasterChange';
import { WORK_ORDER_LOOKUP_SAMPLE_PAYLOAD, callWorkOrderLookup, normalizeWorkOrderLookupPayload } from '@/lib/sapWorkOrderLookup';
import { loadLatestStockLookupPayload, saveLatestStockLookupPayload } from '@/lib/sapStockLookup';
import { CREATE_NOTIFICATION_SAMPLE_PAYLOAD, callCreateNotification, getSapCreateNotificationBusinessResult, normalizeCreateNotificationPayload, saveCreateNotificationTemplate } from '@/lib/sapNotificationCreate';
import { callCreateTaskList, getSapCreateTaskListBusinessResult, loadCreateTaskListTemplate, normalizeCreateTaskListPayload, saveCreateTaskListTemplate } from '@/lib/sapTaskListCreate';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */
interface FieldMapping {
  id: string;
  uiFieldName: string;
  sapParameter: string;
  dataType: string;
  required: boolean;
}

interface ApiConfig {
  id: string;
  name: string;
  system?: string;
  module?: string;
  description: string;
  baseUrl: string;
  endpointPath: string;
  method: string;
  authType: string;
  sapClient: string;
  timeout: string;
  connectionMode: string;
  connectionModeUrl: string;
  connectionModePassword: string;
  status: 'Active' | 'Inactive';
  username: string;
  password: string;
  fields: FieldMapping[];
  responsePreview: string;
  /** Combined JSON payload template sent as one request. */
  bodyTemplate?: string;
  /** Optional wrapper key for the payload (e.g. "report"). */
  bodyRootKey?: string;
}

/* ------------------------------------------------------------------ */
/* Seed data                                                           */
/* ------------------------------------------------------------------ */
const METHOD_COLORS: Record<string, string> = {
  GET: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-300',
  POST: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-300',
  PUT: 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-300',
  PATCH: 'bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-300',
  DELETE: 'bg-red-500/15 text-red-700 dark:text-red-400 border-red-300',
};

const createId = () => Math.random().toString(36).slice(2, 10);

const CONNECTION_MODE_DEFAULTS: Record<string, { baseUrl: string; username: string; password: string; connectionModeUrl: string; connectionModePassword: string }> = {
  'VPN Tunnel': { baseUrl: 'https://sap-vpn.company.com:8000', username: 'SAP_VPN_USER', password: 'vpn_secured_pass', connectionModeUrl: 'https://vpn-gateway.company.com:443', connectionModePassword: 'vpn_mode_pass' },
  'Direct': { baseUrl: 'https://sap-direct.company.com:8000', username: 'SAP_DIRECT_USER', password: 'direct_secured_pass', connectionModeUrl: 'https://direct-link.company.com:8000', connectionModePassword: 'direct_mode_pass' },
  'Cloud Connector': { baseUrl: 'https://sap-cloud.company.com:443', username: 'SAP_CLOUD_USER', password: 'cloud_secured_pass', connectionModeUrl: 'https://cloud-connector.company.com:8443', connectionModePassword: 'cloud_mode_pass' },
  'Proxy Tunnel': { baseUrl: 'https://sap-proxy.company.com:8443', username: 'SAP_PROXY_USER', password: 'proxy_secured_pass', connectionModeUrl: 'https://proxy-tunnel.company.com:3128', connectionModePassword: 'proxy_mode_pass' },
};

const MODULE_OPTIONS = ['Common', 'Plant Maintenance', 'Inventory', 'Reports', 'KPI', 'Other'];

const isChangeNotificationConfig = (cfg: Pick<ApiConfig, 'name'>) =>
  cfg.name.toLowerCase().trim() === 'change notification';
const isCreateNotificationConfig = (cfg: Pick<ApiConfig, 'name'>) =>
  /^create\s+notification$/i.test(cfg.name.toLowerCase().trim());
const isChangeEquipmentConfig = (cfg: Pick<ApiConfig, 'name'>) =>
  /(change|update)\s+(equipment|euipment|equi?p?ment)|change.*equi|update.*equi/i.test(cfg.name.toLowerCase().trim());
const isCreateWorkOrderConfig = (cfg: Pick<ApiConfig, 'name'>) =>
  /(create|add)\s+(work\s*order|workorder|order)|work\s*order\s*(create|creation)/i.test(cfg.name.toLowerCase().trim());
const isChangeWorkOrderConfig = (cfg: Pick<ApiConfig, 'name'>) =>
  /(change|update)\s+(work\s*order|workorder|order)|change.*work|update.*work/i.test(cfg.name.toLowerCase().trim());
const isOrderConfirmationConfig = (cfg: Pick<ApiConfig, 'name'>) =>
  /(order\s*confirmation|create\s+order\s*confirmation|confirm\s+order|confirmation)/i.test(cfg.name.toLowerCase().trim());
const isOrderConfirmationDisplayConfig = (cfg: Pick<ApiConfig, 'name'>) =>
  /(fetch|display|get|detail).*order.*confirmation|order.*(fetch|display|get|detail)|order\s*details/i.test(cfg.name.toLowerCase().trim());
const isCreateFunctionalLocationConfig = (cfg: Pick<ApiConfig, 'name'>) =>
  /(create|add)\s+(functional\s*location|funct?ional|floc)|functional\s*location\s*(create|creation)/i.test(cfg.name.toLowerCase().trim());
const isChangeFunctionalLocationConfig = (cfg: Pick<ApiConfig, 'name'>) =>
  /(change|update)\s+(functional\s*location|funct?ional|floc)|functional\s*location\s*(change|update)/i.test(cfg.name.toLowerCase().trim());
const isCreateTaskListConfig = (cfg: Pick<ApiConfig, 'name'>) =>
  /create\s+task\s*list|create\s+tasklist|task\s*list\s+create/i.test(cfg.name.toLowerCase().trim());
const isWorkOrderLookupConfig = (cfg: Pick<ApiConfig, 'name' | 'endpointPath'>) =>
  !/(create|change|update|add|edit|modify)/i.test(cfg.name.toLowerCase().trim()) && (
    /analytics\/workorder\/order/i.test(cfg.endpointPath || '') ||
    /(get|fetch|lookup|display|detail)\s+work\s*orders?|work\s*order\s*(lookup|detail|display|get|fetch)/i.test(cfg.name.toLowerCase().trim())
  );
const isStockLookupConfig = (cfg: Pick<ApiConfig, 'name' | 'endpointPath'>) =>
  /(stock|mb52|warehouse)/i.test(`${cfg.name || ''} ${cfg.endpointPath || ''}`);

const CHANGE_WORK_ORDER_FIELDS: FieldMapping[] = [
  { id: 'wo-1', uiFieldName: 'Order Number', sapParameter: 'NUMBER', dataType: 'String', required: true },
  { id: 'wo-2', uiFieldName: 'Text', sapParameter: 'TEXT', dataType: 'String', required: true },
  { id: 'wo-3', uiFieldName: 'Planner Group', sapParameter: 'PLNGRP', dataType: 'String', required: false },
  { id: 'wo-4', uiFieldName: 'Main Work Center', sapParameter: 'MWRK_CENT', dataType: 'String', required: false },
  { id: 'wo-5', uiFieldName: 'Plant', sapParameter: 'PLANT', dataType: 'String', required: false },
  { id: 'wo-6', uiFieldName: 'Equipment', sapParameter: 'EQUIPMET', dataType: 'String', required: false },
  { id: 'wo-7', uiFieldName: 'Work Center', sapParameter: 'WEK_CENTR', dataType: 'String', required: false },
  { id: 'wo-8', uiFieldName: 'Operation Text', sapParameter: 'OPRTTEXT', dataType: 'String', required: false },
  { id: 'wo-9', uiFieldName: 'Required Quantity', sapParameter: 'REQ_QUAN', dataType: 'String', required: false },
  { id: 'wo-10', uiFieldName: 'Storage Location', sapParameter: 'STR_LOC', dataType: 'String', required: false },
];

const CREATE_WORK_ORDER_FIELDS: FieldMapping[] = [
  { id: 'woc-1', uiFieldName: 'Order Number', sapParameter: 'AUFNR', dataType: 'String', required: false },
  { id: 'woc-2', uiFieldName: 'Order Type', sapParameter: 'AUART', dataType: 'String', required: true },
  { id: 'woc-3', uiFieldName: 'Description', sapParameter: 'KTEXT', dataType: 'String', required: true },
  { id: 'woc-4', uiFieldName: 'Priority', sapParameter: 'PRIOK', dataType: 'String', required: true },
  { id: 'woc-5', uiFieldName: 'Planner Group', sapParameter: 'INGPR', dataType: 'String', required: true },
  { id: 'woc-6', uiFieldName: 'Planning Plant', sapParameter: 'IWERK', dataType: 'String', required: true },
  { id: 'woc-7', uiFieldName: 'Equipment', sapParameter: 'EQUNR', dataType: 'String', required: false },
  { id: 'woc-8', uiFieldName: 'Functional Location', sapParameter: 'TPLNR', dataType: 'String', required: false },
  { id: 'woc-9', uiFieldName: 'Notification', sapParameter: 'QMNUM', dataType: 'String', required: false },
  { id: 'woc-10', uiFieldName: 'Work Center', sapParameter: 'VAPLZ', dataType: 'String', required: true },
  { id: 'woc-11', uiFieldName: 'Plant', sapParameter: 'VAWRK', dataType: 'String', required: true },
  { id: 'woc-12', uiFieldName: 'Maintenance Activity Type', sapParameter: 'ILART', dataType: 'String', required: true },
  { id: 'woc-13', uiFieldName: 'Operation Activity Type', sapParameter: 'OPERATIONS[].LARNT', dataType: 'String', required: true },
  { id: 'woc-14', uiFieldName: 'Operation Work Center', sapParameter: 'OPERATIONS[].ARBPL', dataType: 'String', required: true },
  { id: 'woc-15', uiFieldName: 'Operation Plant', sapParameter: 'OPERATIONS[].WERKS', dataType: 'String', required: true },
  { id: 'woc-16', uiFieldName: 'Control Key', sapParameter: 'OPERATIONS[].STEUS', dataType: 'String', required: true },
  { id: 'woc-17', uiFieldName: 'Operation Text', sapParameter: 'OPERATIONS[].LTXA1', dataType: 'String', required: true },
  { id: 'woc-18', uiFieldName: 'Component Material', sapParameter: 'COMPONENTS[].MATNR', dataType: 'String', required: false },
  { id: 'woc-19', uiFieldName: 'Storage Location', sapParameter: 'COMPONENTS[].LGORT', dataType: 'String', required: false },
];

const hasCreateWorkOrderFields = (cfg: Pick<ApiConfig, 'fields'>) =>
  cfg.fields.some(f => f.sapParameter === 'AUFNR') && cfg.fields.some(f => f.sapParameter === 'OPERATIONS[].LTXA1');

const CREATE_TASK_LIST_FIELDS: FieldMapping[] = [
  { id: 'tlc-1', uiFieldName: 'Task List Type', sapParameter: 'PLNTY', dataType: 'String', required: true },
  { id: 'tlc-2', uiFieldName: 'Group Counter', sapParameter: 'PLNAL', dataType: 'String', required: true },
  { id: 'tlc-3', uiFieldName: 'Task List Usage', sapParameter: 'VERWE', dataType: 'String', required: true },
  { id: 'tlc-4', uiFieldName: 'Plant', sapParameter: 'WERKS', dataType: 'String', required: true },
  { id: 'tlc-5', uiFieldName: 'Status', sapParameter: 'STATU', dataType: 'String', required: true },
  { id: 'tlc-6', uiFieldName: 'Routing Description', sapParameter: 'KTEXT', dataType: 'String', required: true },
  { id: 'tlc-7', uiFieldName: 'Maintenance Strategy', sapParameter: 'STRAT', dataType: 'String', required: true },
  { id: 'tlc-8', uiFieldName: 'Inspection Point Field Combination', sapParameter: 'SLWBEZ', dataType: 'String', required: true },
  { id: 'tlc-9', uiFieldName: 'Work Center', sapParameter: 'ARBPL', dataType: 'String', required: true },
];

const ORDER_CONFIRMATION_FIELDS: FieldMapping[] = [
  { id: 'oc-1', uiFieldName: 'Order Number', sapParameter: 'AUFNRD', dataType: 'String', required: true },
  { id: 'oc-2', uiFieldName: 'Confirmation Number', sapParameter: 'RUECK', dataType: 'String', required: false },
  { id: 'oc-3', uiFieldName: 'Operation', sapParameter: 'VORNR', dataType: 'String', required: true },
  { id: 'oc-4', uiFieldName: 'Plant', sapParameter: 'PLANT', dataType: 'String', required: true },
  { id: 'oc-5', uiFieldName: 'Work Center', sapParameter: 'WORK_CNTR', dataType: 'String', required: true },
  { id: 'oc-6', uiFieldName: 'Personnel Number', sapParameter: 'PERS_NO', dataType: 'String', required: false },
  { id: 'oc-7', uiFieldName: 'Posting Date', sapParameter: 'POSTG_DATE', dataType: 'Date', required: true },
  { id: 'oc-8', uiFieldName: 'Actual Work', sapParameter: 'ACT_WORK', dataType: 'Decimal', required: true },
  { id: 'oc-9', uiFieldName: 'Actual Work Unit', sapParameter: 'UN_WORK', dataType: 'String', required: true },
  { id: 'oc-10', uiFieldName: 'Final Confirmation', sapParameter: 'AUERU', dataType: 'String', required: false },
  { id: 'oc-11', uiFieldName: 'Remaining Work Indicator', sapParameter: 'LEKNW', dataType: 'String', required: false },
  { id: 'oc-12', uiFieldName: 'Confirmation Reason', sapParameter: 'BEMOT', dataType: 'String', required: false },
  { id: 'oc-13', uiFieldName: 'Automatic Final Confirmation', sapParameter: 'AUSOR', dataType: 'String', required: false },
  { id: 'oc-14', uiFieldName: 'Remaining Work', sapParameter: 'OFMNW_2', dataType: 'Decimal', required: false },
  { id: 'oc-15', uiFieldName: 'Remaining Work Unit', sapParameter: 'OFMNU', dataType: 'String', required: false },
  { id: 'oc-16', uiFieldName: 'Actual Start Date', sapParameter: 'ISDD', dataType: 'Date', required: false },
  { id: 'oc-17', uiFieldName: 'Actual Start Time', sapParameter: 'ISDZ', dataType: 'String', required: false },
  { id: 'oc-18', uiFieldName: 'Actual Finish Date', sapParameter: 'IEDD', dataType: 'Date', required: false },
  { id: 'oc-19', uiFieldName: 'Actual Finish Time', sapParameter: 'IEDZ', dataType: 'String', required: false },
  { id: 'oc-20', uiFieldName: 'Reason for Variance', sapParameter: 'GRUND', dataType: 'String', required: false },
  { id: 'oc-21', uiFieldName: 'Confirmation Text', sapParameter: 'LTXA1', dataType: 'String', required: false },
];

const ORDER_CONFIRMATION_DISPLAY_FIELDS: FieldMapping[] = [
  { id: 'ocd-1', uiFieldName: 'Order Number', sapParameter: 'ORDER', dataType: 'String', required: true },
];

const NOTIFICATION_DISPLAY_FIELDS: FieldMapping[] = [
  { id: 'nd-1', uiFieldName: 'Notification No', sapParameter: 'notificationNumber', dataType: 'String', required: true },
  { id: 'nd-2', uiFieldName: 'Notification Status', sapParameter: 'notificationStatus', dataType: 'String', required: false },
  { id: 'nd-3', uiFieldName: 'Notification Type', sapParameter: 'notification.qmart', dataType: 'String', required: false },
  { id: 'nd-4', uiFieldName: 'Short Text', sapParameter: 'notification.qmtxt', dataType: 'String', required: false },
  { id: 'nd-5', uiFieldName: 'Functional Location', sapParameter: 'notification.tplnr', dataType: 'String', required: false },
  { id: 'nd-6', uiFieldName: 'Equipment Number', sapParameter: 'notification.equnr', dataType: 'String', required: false },
  { id: 'nd-7', uiFieldName: 'Planner Group', sapParameter: 'notification.ingrp', dataType: 'String', required: false },
  { id: 'nd-8', uiFieldName: 'Maintenance Planning Plant', sapParameter: 'notification.iwerk', dataType: 'String', required: false },
  { id: 'nd-9', uiFieldName: 'Work Center', sapParameter: 'notification.gewrk', dataType: 'String', required: false },
  { id: 'nd-10', uiFieldName: 'Maintenance Plant', sapParameter: 'notification.swerk', dataType: 'String', required: false },
  { id: 'nd-11', uiFieldName: 'Breakdown Indicator', sapParameter: 'notification.msaus', dataType: 'String', required: false },
  { id: 'nd-12', uiFieldName: 'Breakdown Duration', sapParameter: 'notification.downtime', dataType: 'Number', required: false },
  { id: 'nd-13', uiFieldName: 'Name of Person Reporting Notification', sapParameter: 'notification.qmnam', dataType: 'String', required: false },
  { id: 'nd-14', uiFieldName: 'Priority', sapParameter: 'notification.priok', dataType: 'String', required: false },
  { id: 'nd-15', uiFieldName: 'Created By', sapParameter: 'notification.createdBy', dataType: 'String', required: false },
  { id: 'nd-16', uiFieldName: 'Date of Notification', sapParameter: 'notification.qmdat', dataType: 'Date', required: false },
  { id: 'nd-17', uiFieldName: 'Time of Notification', sapParameter: 'notification.mzeit', dataType: 'String', required: false },
  { id: 'nd-18', uiFieldName: 'Required Start Date', sapParameter: 'notification.strmn', dataType: 'Date', required: false },
  { id: 'nd-19', uiFieldName: 'Required End Date', sapParameter: 'notification.ltrmn', dataType: 'Date', required: false },
  { id: 'nd-20', uiFieldName: 'Required Start Time', sapParameter: 'notification.dessttime', dataType: 'String', required: false },
  { id: 'nd-21', uiFieldName: 'Required End Time', sapParameter: 'notification.desendtm', dataType: 'String', required: false },
  { id: 'nd-22', uiFieldName: 'Start of Malfunction (Date)', sapParameter: 'notification.ausvn', dataType: 'Date', required: false },
  { id: 'nd-23', uiFieldName: 'End of Malfunction (Date)', sapParameter: 'notification.endmlfndate', dataType: 'Date', required: false },
  { id: 'nd-24', uiFieldName: 'Start of Malfunction (Time)', sapParameter: 'notification.strmlfntime', dataType: 'String', required: false },
  { id: 'nd-25', uiFieldName: 'End of Malfunction (Time)', sapParameter: 'notification.endmlfntime', dataType: 'String', required: false },
  { id: 'nd-26', uiFieldName: 'Items', sapParameter: 'notification.items[]', dataType: 'Array', required: false },
  { id: 'nd-27', uiFieldName: 'Causes', sapParameter: 'notification.cause[]', dataType: 'Array', required: false },
  { id: 'nd-28', uiFieldName: 'Tasks', sapParameter: 'notification.task[]', dataType: 'Array', required: false },
  { id: 'nd-29', uiFieldName: 'Activities', sapParameter: 'notification.activity[]', dataType: 'Array', required: false },
];

const CREATE_NOTIFICATION_SAMPLE_RESPONSE = [
  { MSGTXT: 'Notification 10004156 created successfully.', NUMBER: '200', STATUS: 'TRUE' },
];

const CHANGE_NOTIFICATION_SAMPLE_RESPONSE = [
  { MSGTXT: 'Notification 10004156 updated successfully.', NUMBER: '200', STATUS: 'TRUE' },
];

const CHANGE_NOTIFICATION_SAMPLE_PAYLOAD = {
  CHANGE: {
    QMNUM: '10004156',
    qmart: 'M1',
    qmtxt: 'test1',
    tplnr: 'SIPL-1237',
    equnr: '',
    ingrp: '',
    iwerk: '',
    gewrk: 'MECH01',
    swerk: '1083',
    msaus: '1',
    qmnam: 'USER01',
    priok: '1',
    qmdat: '20260827',
    mzeit: '103000',
    strmn: '20260828',
    ltrmn: '20260830',
    ausvn: '20260828',
    auztv: '080000',
    items: [{ qlfdpos: '1', fetxt: 'SIPL', otgrp: '', oteil: '', FEGRP: '', FECOD: '' }],
  },
};




const NOTIFICATION_FETCH_SAMPLE_RESPONSE = [
  {
    notificationNumber: '160000000000',
    notificationStatus: 'OSNO',
    notification: {
      qmart: 'R6', qmtxt: 'Condition based Maintenance', tplnr: '3750-RDFPIT', equnr: '100000052',
      ingrp: 'OPR', iwerk: '3750', gewrk: '10001958', swerk: '3750', msaus: '', downtime: 0,
      qmnam: '', priok: '', createdBy: 'SAPUSER', qmdat: '2026-09-25', mzeit: '16:11:13',
      strmn: '2026-09-25', ltrmn: '0000-00-00', dessttime: '16:11:13', desendtm: '00:00:00',
      ausvn: '0000-00-00', endmlfndate: '0000-00-00', strmlfntime: '00:00:00', endmlfntime: '00:00:00',
      items: [], cause: [], task: [], activity: [],
    },
  },
];

const WORK_ORDER_LOOKUP_FIELDS: FieldMapping[] = [
  { id: 'wol-1', uiFieldName: 'Order Number', sapParameter: 'order', dataType: 'String', required: true },
];

const CREATE_FUNCTIONAL_LOCATION_FIELDS: FieldMapping[] = [
  { id: 'fl-1', uiFieldName: 'Function Location Number', sapParameter: 'TPLNR', dataType: 'String', required: true },
  { id: 'fl-2', uiFieldName: 'Object Type', sapParameter: 'EQART', dataType: 'String', required: true },
  { id: 'fl-3', uiFieldName: 'Start From', sapParameter: 'START_FROM', dataType: 'Date', required: true },
  { id: 'fl-4', uiFieldName: 'Maintenance Planning Plant', sapParameter: 'IWERK', dataType: 'String', required: true },
  { id: 'fl-5', uiFieldName: 'Description', sapParameter: 'KTX01', dataType: 'String', required: true },
  { id: 'fl-6', uiFieldName: 'Planning Plant', sapParameter: 'SWERK', dataType: 'String', required: true },
  { id: 'fl-7', uiFieldName: 'Location', sapParameter: 'STORT', dataType: 'String', required: false },
  { id: 'fl-8', uiFieldName: 'Plant Section', sapParameter: 'BEBER', dataType: 'String', required: false },
  { id: 'fl-9', uiFieldName: 'Location/Address ID', sapParameter: 'LGWID', dataType: 'String', required: false },
  { id: 'fl-10', uiFieldName: 'Cost Center', sapParameter: 'KOSTL', dataType: 'String', required: false },
  { id: 'fl-11', uiFieldName: 'Company Code', sapParameter: 'BUKRS', dataType: 'String', required: false },
  { id: 'fl-12', uiFieldName: 'Structure Indicator', sapParameter: 'TPLKZ', dataType: 'String', required: false },
  { id: 'fl-13', uiFieldName: 'Category', sapParameter: 'FLTYP', dataType: 'String', required: false },
  { id: 'fl-14', uiFieldName: 'Parent Functional Location', sapParameter: 'TPLMA', dataType: 'String', required: false },
  { id: 'fl-15', uiFieldName: 'Acquisition Value', sapParameter: 'ACQUISVAL', dataType: 'String', required: false },
  { id: 'fl-16', uiFieldName: 'Currency', sapParameter: 'CURRENCY', dataType: 'String', required: false },
  { id: 'fl-17', uiFieldName: 'Construction Year', sapParameter: 'CONSTYEAR', dataType: 'String', required: false },
  { id: 'fl-18', uiFieldName: 'Construction Month', sapParameter: 'CONSTMONTH', dataType: 'String', required: false },
  { id: 'fl-19', uiFieldName: 'ABC Indicator', sapParameter: 'ABCINDIC', dataType: 'String', required: false },
  { id: 'fl-20', uiFieldName: 'Sort Field', sapParameter: 'SORTFIELD', dataType: 'String', required: false },
  { id: 'fl-21', uiFieldName: 'Planner Group', sapParameter: 'PLANGROUP', dataType: 'String', required: false },
  { id: 'fl-22', uiFieldName: 'Catalog Profile', sapParameter: 'CATPROFILE', dataType: 'String', required: false },
  { id: 'fl-23', uiFieldName: 'Created By', sapParameter: 'READ_CRNAM', dataType: 'String', required: false },
  { id: 'fl-24', uiFieldName: 'Created On', sapParameter: 'READ_CRDAT', dataType: 'Date', required: false },
  { id: 'fl-25', uiFieldName: 'Position in Superior Functional Location', sapParameter: 'POSNR', dataType: 'String', required: false },
  { id: 'fl-26', uiFieldName: 'Installation Allowed', sapParameter: 'EQINSTALL', dataType: 'String', required: false },
  { id: 'fl-27', uiFieldName: 'Equipment Installed', sapParameter: 'EQUIPMENT', dataType: 'String', required: false },
];

const DISPLAY_FUNCTIONAL_LOCATION_FIELDS: FieldMapping[] = CREATE_FUNCTIONAL_LOCATION_FIELDS.map((field, index) => ({
  ...field,
  id: `fld-${index + 1}`,
  required: false,
})).map(field => ({
  ...field,
  uiFieldName: ({
    TPLNR: 'Functional Location',
    EQART: 'Type of Technical Object',
    START_FROM: 'Start-up Date of the Technical Object',
    IWERK: 'Maintenance Planning Plant',
    KTX01: 'Description of Technical Object',
    SWERK: 'Maintenance Plant',
    STORT: 'Asset Location',
    BEBER: 'Plant Section',
    LGWID: 'Work Center',
    KOSTL: 'Cost Center',
    BUKRS: 'Company Code',
    TPLKZ: 'Functional Location Structure Indicator',
    FLTYP: 'Functional Location Category',
    TPLMA: 'Superior Functional Location',
    ACQUISVAL: 'Acquisition Value',
    CURRENCY: 'Currency Key',
    CONSTYEAR: 'Year of Construction',
    CONSTMONTH: 'Month of Construction',
    ABCINDIC: 'ABC Indicator',
    SORTFIELD: 'Sort Field',
    PLANGROUP: 'Planner Group for Customer Service and Plant Maintenance',
    CATPROFILE: 'Catalog Profile',
    READ_CRNAM: 'Name of Person Responsible for Creating the Object',
    READ_CRDAT: 'Date on Which the Record Was Created',
    POSNR: 'Position in Superior Technical Object',
    EQINSTALL: 'Installation of Equipment Allowed at the Functional Location',
    EQUIPMENT: 'Equipment Number',
  } as Record<string, string>)[field.sapParameter] || field.uiFieldName,
}));

const DISPLAY_WORK_CENTER_FIELDS: FieldMapping[] = [
  ['Work Center', 'arbpl'], ['Plant', 'werks'], ['Usage', 'verwe'],
  ['Plant Assignment / Usage', 'planv'], ['Person Responsible', 'veran'],
  ['Standard Value Key', 'vgwts'], ['Control Key', 'steus'], ['Work Center Description', 'ktext'],
  ['Capacity Category', 'items[].kapart'], ['Plant', 'items[].werks'],
  ['Capacity Planning Version', 'items[].planr'], ['Capacity Base Unit of Measurement', 'items[].meins'],
  ['Capacity Utilization / Operating Rate', 'items[].ngrad'],
  ['Number of Individual Capacities', 'items[].aznor'], ['Break / Pause Time', 'items[].pause'],
  ['Factory Calendar ID', 'items[].kalid'], ['Version', 'items[].versa'],
  ['Capacity Relevant Indicator', 'items[].kapter'], ['Valid From Date', 'items[].begda'],
  ['Valid To Date', 'items[].endda'], ['Formula / Standard Value Formula 1', 'items[].fork1'],
  ['Formula / Standard Value Formula 2', 'items[].fork2'], ['Formula / Standard Value Formula 3', 'items[].fork3'],
  ['Formula / Standard Value Formula N', 'items[].forkn'], ['Capacity Category Description', 'items[].ktext'],
  ['Cost Center', 'items[].kostl'], ['Controlling Area', 'items[].kokrs'], ['Activity Type', 'items[].lstar'],
].map(([uiFieldName, sapParameter], index) => ({
  id: `work-center-display-${index + 1}`, uiFieldName, sapParameter, dataType: 'String', required: false,
}));

const DISPLAY_CLASS_MASTER_FIELDS: FieldMapping[] = [
  ['Class Number', 'KLASSE_D'], ['Class Type', 'KLASSENART'], ['Class Status', 'KLSTATUS'],
  ['Class Group', 'KLASSENGR'], ['Valid From', 'VALID_FROM'], ['Valid To', 'VALID_TO'],
  ['Description', 'DESC'], ['Characteristic Name', 'CHAR[].NAME_CHAR'],
].map(([uiFieldName, sapParameter], index) => ({
  id: `class-master-display-${index + 1}`, uiFieldName, sapParameter, dataType: 'String', required: false,
}));

const CREATE_CLASS_MASTER_FIELDS: FieldMapping[] = [
  ['Class number', 'KLASSE_D'], ['Class type', 'KLASSENART'], ['Class status', 'KLSTATUS'],
  ['Class group', 'KLASSENGR'], ['VALID FROM', 'VALID_FROM'], ['VALID TO', 'VALID_TO'],
  ['Description', 'DESC'], ['Characteristics', 'char[].NAME_CHAR'],
].map(([uiFieldName, sapParameter], index) => ({
  id: `class-master-create-${index + 1}`, uiFieldName, sapParameter, dataType: 'String', required: false,
}));

const CHANGE_CLASS_MASTER_FIELDS: FieldMapping[] = [
  ['Class number', 'KLASSE_D'], ['Class type', 'KLASSENART'], ['Class status', 'KLSTATUS'],
  ['Class group', 'KLASSENGR'], ['VALID FROM', 'VALID_FROM'], ['VALID TO', 'VALID_TO'],
  ['Description', 'DESC'], ['Characteristics', 'CHAR[].NAME_CHAR'],
].map(([uiFieldName, sapParameter], index) => ({
  id: `class-master-change-${index + 1}`, uiFieldName, sapParameter, dataType: 'String', required: false,
}));

const CHANGE_WORK_CENTER_FIELDS: FieldMapping[] = [
  ['Work Center', 'arbpl'], ['Plant', 'werks'], ['Usage', 'verwe'],
  ['Work Center Description', 'ktext'], ['Person Responsible', 'veran'],
  ['Plant Assignment / Usage', 'planv'], ['Standard Value Key', 'vgwts'],
  ['Control Key', 'steus'], ['Capacity Category', 'items[].kapart'],
  ['Capacity Plant', 'items[].werks'], ['Capacity Description', 'items[].ktext'],
  ['Capacity Planning Version', 'items[].planr'], ['Capacity Base Unit of Measurement', 'items[].meins'],
  ['Capacity Utilization / Operating Rate', 'items[].ngrad'],
  ['Number of Individual Capacities', 'items[].aznor'],
  ['Capacity Relevant Indicator', 'items[].KAPTER'],
  ['Formula / Standard Value Formula 1', 'items[].fork1'],
  ['Formula / Standard Value Formula 2', 'items[].fork2'],
  ['Formula / Standard Value Formula 3', 'items[].fork3'],
  ['Formula / Standard Value Formula N', 'items[].forkn'], ['Capacity Name', 'items[].KAPNAME'],
  ['Factory Calendar ID', 'items[].KALID'], ['Version', 'items[].VERSA'],
  ['Formula for Duration', 'items[].FORML1'], ['Controlling Area', 'items[].KOKRS'],
  ['Cost Center', 'items[].kostl'], ['Valid From Date', 'items[].begda'],
  ['Valid To Date', 'items[].endda'], ['Start Time', 'items[].begzt'],
  ['End Time', 'items[].endzt'], ['Activity Type', 'items[].lstar'],
  ['Break / Pause Time', 'items[].pause'],
].map(([uiFieldName, sapParameter], index) => ({
  id: `work-center-change-${index + 1}`, uiFieldName, sapParameter, dataType: 'String', required: false,
}));

const CHANGE_FUNCTIONAL_LOCATION_FIELDS: FieldMapping[] = [
  { id: 'flc-1', uiFieldName: 'Function Location Number', sapParameter: 'TPLNR', dataType: 'String', required: true },
  { id: 'flc-2', uiFieldName: 'Object Type', sapParameter: 'EQART', dataType: 'String', required: true },
  { id: 'flc-3', uiFieldName: 'Start From', sapParameter: 'START_FROM', dataType: 'Date', required: true },
  { id: 'flc-4', uiFieldName: 'Maintenance Planning Plant', sapParameter: 'IWERK', dataType: 'String', required: true },
  { id: 'flc-5', uiFieldName: 'Description', sapParameter: 'KTX01', dataType: 'String', required: true },
  { id: 'flc-6', uiFieldName: 'Planning Plant', sapParameter: 'SWERK', dataType: 'String', required: true },
  { id: 'flc-7', uiFieldName: 'Storage Location', sapParameter: 'STORT', dataType: 'String', required: false },
  { id: 'flc-8', uiFieldName: 'Plant Section', sapParameter: 'BEBER', dataType: 'String', required: false },
  { id: 'flc-9', uiFieldName: 'Location/Address ID', sapParameter: 'LGWID', dataType: 'String', required: false },
  { id: 'flc-10', uiFieldName: 'Cost Center', sapParameter: 'KOSTL', dataType: 'String', required: false },
  { id: 'flc-11', uiFieldName: 'Company Code', sapParameter: 'BUKRS', dataType: 'String', required: false },
  { id: 'flc-12', uiFieldName: 'Structure Indicator', sapParameter: 'TPLKZ', dataType: 'String', required: false },
  { id: 'flc-13', uiFieldName: 'Category', sapParameter: 'FLTYP', dataType: 'String', required: false },
  { id: 'flc-14', uiFieldName: 'Parent Functional Location', sapParameter: 'TPLMA', dataType: 'String', required: false },
  { id: 'flc-15', uiFieldName: 'Acquisition Value', sapParameter: 'ACQUISVAL', dataType: 'String', required: false },
  { id: 'flc-16', uiFieldName: 'Currency', sapParameter: 'CURRENCY', dataType: 'String', required: false },
  { id: 'flc-17', uiFieldName: 'Construction Year', sapParameter: 'CONSTYEAR', dataType: 'String', required: false },
  { id: 'flc-18', uiFieldName: 'Construction Month', sapParameter: 'CONSTMONTH', dataType: 'String', required: false },
  { id: 'flc-19', uiFieldName: 'ABC Indicator', sapParameter: 'ABCINDIC', dataType: 'String', required: false },
  { id: 'flc-20', uiFieldName: 'Sort Field', sapParameter: 'SORTFIELD', dataType: 'String', required: false },
  { id: 'flc-21', uiFieldName: 'Planner Group', sapParameter: 'PLANGROUP', dataType: 'String', required: false },
  { id: 'flc-22', uiFieldName: 'Catalog Profile', sapParameter: 'CATPROFILE', dataType: 'String', required: false },
  { id: 'flc-23', uiFieldName: 'Created By', sapParameter: 'READ_CRNAM', dataType: 'String', required: false },
  { id: 'flc-24', uiFieldName: 'Created On', sapParameter: 'READ_CRDAT', dataType: 'Date', required: false },
  { id: 'flc-25', uiFieldName: 'Position in Superior Functional Location', sapParameter: 'POSNR', dataType: 'String', required: false },
  { id: 'flc-26', uiFieldName: 'Installation Allowed', sapParameter: 'EQINSTALL', dataType: 'String', required: false },
  { id: 'flc-27', uiFieldName: 'Equipment Installed', sapParameter: 'EQUIPMENT', dataType: 'String', required: false },
];

const CHANGE_NOTIFICATION_TEMPLATE_KEY = 'sap_change_notification_working_payload';
const CHANGE_EQUIPMENT_TEMPLATE_KEY = 'sap_change_equipment_working_payload';
const CHANGE_WORK_ORDER_TEMPLATE_KEY = 'sap_change_work_order_working_payload';
const ORDER_CONFIRMATION_TEMPLATE_KEY = 'sap_order_confirmation_working_payload';
const CHANGE_FUNCTIONAL_LOCATION_TEMPLATE_KEY = 'sap_change_functional_location_working_payload';

const SAP_BASE = 'https://sap-server:8000';

const parseRequestJson = (raw: string): { ok: true; value: unknown } | { ok: false; message: string } => {
  const source = raw.trim() || '{}';
  try {
    return { ok: true, value: JSON.parse(source) };
  } catch (firstError) {
    const withoutTrailingCommas = source.replace(/,\s*([}\]])/g, '$1');
    if (withoutTrailingCommas !== source) {
      try {
        return { ok: true, value: JSON.parse(withoutTrailingCommas) };
      } catch {
        // Fall through to the original parse error message below.
      }
    }
    return { ok: false, message: firstError instanceof Error ? firstError.message : 'Invalid JSON request body' };
  }
};

const INITIAL_CONFIGS: ApiConfig[] = [
  {
    id: '1', name: 'Get Work Orders', description: 'Retrieve all PM work orders', baseUrl: SAP_BASE,
    endpointPath: '/api/work-orders', method: 'GET',
    authType: 'Basic Auth', sapClient: '100', timeout: '30000', connectionMode: 'VPN Tunnel',
     status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: [
      { id: '1', uiFieldName: 'Order Number', sapParameter: 'MaintenanceOrder', dataType: 'String', required: true },
      { id: '2', uiFieldName: 'Description', sapParameter: 'MaintenanceOrderDesc', dataType: 'String', required: false },
    ],
    responsePreview: '',
  },
  {
    id: '2', name: 'Create Work Order', description: 'Create a new PM work order', baseUrl: SAP_BASE,
    endpointPath: '/sap/opu/odata/sap/API_MAINTORDER/MaintenanceOrder?sap-client=100', method: 'POST',
    authType: 'Basic Auth', sapClient: '100', timeout: '30000', connectionMode: 'VPN Tunnel',
     status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: CREATE_WORK_ORDER_FIELDS,
    responsePreview: JSON.stringify(CREATE_WORK_ORDER_SAMPLE_RESPONSE, null, 2),
  },
  {
    id: '8', name: 'Change Work Order', description: 'Update/change an existing PM work order', baseUrl: SAP_BASE,
    endpointPath: '/sap/opu/odata/sap/API_MAINTORDER/MaintenanceOrder?sap-client=100', method: 'POST',
    authType: 'Basic Auth', sapClient: '100', timeout: '30000', connectionMode: 'VPN Tunnel',
     status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: CHANGE_WORK_ORDER_FIELDS,
    responsePreview: '4000682   ORDER UPDATED SUCCESSFULLY',
  },
  {
    id: '9', name: 'Order Confirmation', description: 'Create/save a work order confirmation', baseUrl: SAP_BASE,
    endpointPath: '/sap/opu/odata/sap/API_PROD_ORDER_CONFIRMATION/OrderConfirmation?sap-client=100', method: 'POST',
    authType: 'Basic Auth', sapClient: '100', timeout: '30000', connectionMode: 'VPN Tunnel',
     status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: ORDER_CONFIRMATION_FIELDS,
    responsePreview: '[{"MSGTXT":"Confirmation of order 4000775 saved successfully","NUMBER":"200","STATUS":"TRUE"}]',
  },
  {
    id: '10', name: 'Order Confirmation Display', description: 'Fetch order details for confirmation display', baseUrl: SAP_BASE,
    endpointPath: '/sap/opu/odata/sap/API_PROD_ORDER_CONFIRMATION/OrderDetails?sap-client=100', method: 'POST',
    authType: 'Basic Auth', sapClient: '100', timeout: '30000', connectionMode: 'VPN Tunnel',
     status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: ORDER_CONFIRMATION_DISPLAY_FIELDS,
    responsePreview: JSON.stringify(ORDER_CONFIRMATION_FETCH_SAMPLE_RESPONSE, null, 2),
  },
  {
    id: '3', name: 'Get Notifications', description: 'Retrieve maintenance notifications (DAM)', baseUrl: '',
    endpointPath: '/dam/notification/notification?sap-client=300', method: 'GET',
    authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
     status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: NOTIFICATION_DISPLAY_FIELDS,
    responsePreview: JSON.stringify(NOTIFICATION_FETCH_SAMPLE_RESPONSE, null, 2),
  },

  {
    id: '4', name: 'Get Equipment', description: 'Retrieve equipment master data', baseUrl: SAP_BASE,
    endpointPath: '/dam/ie01/create?sap-client=300', method: 'GET',
    authType: 'Basic Auth', sapClient: '300', timeout: '30000', connectionMode: 'Via Proxy Server',
     status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: [
      { id: '1', uiFieldName: 'Equipment Number', sapParameter: 'EQUNR', dataType: 'String', required: false },
      { id: '2', uiFieldName: 'Description', sapParameter: 'KTX01', dataType: 'String', required: false },
      { id: '3', uiFieldName: 'Object Type', sapParameter: 'EQART', dataType: 'String', required: false },
      { id: '4', uiFieldName: 'Equipment Category', sapParameter: 'EQTYP', dataType: 'String', required: false },
      { id: '5', uiFieldName: 'Manufacturer', sapParameter: 'HERST', dataType: 'String', required: false },
      { id: '6', uiFieldName: 'Maintenance Plant', sapParameter: 'SWERK', dataType: 'String', required: false },
      { id: '7', uiFieldName: 'Planning Plant', sapParameter: 'IWERK', dataType: 'String', required: false },
      { id: '8', uiFieldName: 'Functional Location', sapParameter: 'TPLNR', dataType: 'String', required: false },
      { id: '9', uiFieldName: 'Work Center', sapParameter: 'LGWID', dataType: 'String', required: false },
      { id: '10', uiFieldName: 'Cost Center', sapParameter: 'KOSTL', dataType: 'String', required: false },
      { id: '11', uiFieldName: 'Storage Location', sapParameter: 'STORT', dataType: 'String', required: false },
      { id: '12', uiFieldName: 'Warranty Start', sapParameter: 'WARRANTY_START', dataType: 'String', required: false },
      { id: '13', uiFieldName: 'Warranty End', sapParameter: 'WARRANTY_END', dataType: 'String', required: false },
      { id: '14', uiFieldName: 'System Status', sapParameter: 'STTXT', dataType: 'String', required: false },
    ],
    responsePreview: JSON.stringify([
      {
        STTXT: 'AVLB', EQUNR: '20000647', EQTYP: '0', EQART: 'CRANE', IWERK: '',
        KTX01: 'PUMP TEST RSSPL', HERST: 'TATA', BAUJJ: '', BAUMM: '',
        WARRANTY_START: '0000-00-00', WARRANTY_END: '0000-00-00', SWERK: '', STORT: '',
        LGWID: '', KOSTL: '', TPLNR: '', DATAB: '2026-08-25', ANSDT: '2026-08-05', ANSWT: 0,
        TYPBZ: '123', ABCKZ: '', SORTFIELD: '', COMP_CODE: '', ANLNR: '', SERGE: '123',
        INGRP: '', RBNR: '', READ_SUPEQ: '', TECHID: '', INST_POS: '',
      },
    ], null, 2),
  },
  {
    id: '14', name: 'Create Equipment', description: 'Create equipment master data in SAP (DAM)', baseUrl: '',
    endpointPath: '/dam/ie01/create?sap-client=300', method: 'POST',
    authType: 'Basic Auth', sapClient: '300', timeout: '30000', connectionMode: 'Via Proxy Server',
    status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: CREATE_EQUIPMENT_FIELDS,
    responsePreview: JSON.stringify(CREATE_EQUIPMENT_SAMPLE_RESPONSE, null, 2),
    bodyTemplate: JSON.stringify(CREATE_EQUIPMENT_SAMPLE_PAYLOAD, null, 2),
    bodyRootKey: '',
  },



  {
    id: '5', name: 'Display Functional Locations', description: 'Retrieve functional location hierarchy', baseUrl: '',
    endpointPath: '/dam/func_location/funloc?sap-client=300', method: 'GET',
    authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
     status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: DISPLAY_FUNCTIONAL_LOCATION_FIELDS,
    responsePreview: JSON.stringify(DISPLAY_FUNCTIONAL_LOCATION_SAMPLE_RESPONSE, null, 2),
  },
  {
    id: '15', name: 'Display Work center', description: 'Retrieve work centers and capacity details from SAP (DAM)', baseUrl: '',
    endpointPath: '/dam/work_center/center?sap-client=300', method: 'GET',
    authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
    status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: DISPLAY_WORK_CENTER_FIELDS,
    responsePreview: JSON.stringify(DISPLAY_WORK_CENTER_SAMPLE_RESPONSE, null, 2),
    bodyTemplate: '', bodyRootKey: '',
  },
  {
    id: '16', name: 'Change Work Center', description: 'Update an existing work center in SAP (DAM)', baseUrl: '',
    endpointPath: '/dam/work_center/center?sap-client=300', method: 'PUT',
    authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
    status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: CHANGE_WORK_CENTER_FIELDS,
    responsePreview: JSON.stringify(CHANGE_WORK_CENTER_SAMPLE_RESPONSE, null, 2),
    bodyTemplate: JSON.stringify(CHANGE_WORK_CENTER_SAMPLE_PAYLOAD, null, 2), bodyRootKey: 'CHANGE',
  },
  {
    id: '17', name: 'Class Master Display', description: 'Retrieve class master details and characteristics from SAP (DAM)', baseUrl: '',
    endpointPath: '/dam/class/class?sap-client=300', method: 'PUT',
    authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
    status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: DISPLAY_CLASS_MASTER_FIELDS,
    responsePreview: JSON.stringify(DISPLAY_CLASS_MASTER_SAMPLE_RESPONSE, null, 2),
    bodyTemplate: JSON.stringify(DISPLAY_CLASS_MASTER_SAMPLE_PAYLOAD, null, 2), bodyRootKey: '',
  },
  {
    id: '18', name: 'Create Class Master', description: 'Create class master data and characteristics in SAP (DAM)', baseUrl: '',
    endpointPath: '/dam/class/class?sap-client=300', method: 'POST',
    authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
    status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: CREATE_CLASS_MASTER_FIELDS,
    responsePreview: JSON.stringify(CREATE_CLASS_MASTER_SAMPLE_RESPONSE, null, 2),
    bodyTemplate: JSON.stringify(CREATE_CLASS_MASTER_SAMPLE_PAYLOAD, null, 2), bodyRootKey: '',
  },
  {
    id: '19', name: 'Change Class Master', description: 'Update class master data and characteristics in SAP (DAM)', baseUrl: '',
    endpointPath: '/dam/class/class?sap-client=300', method: 'PUT',
    authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
    status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: CHANGE_CLASS_MASTER_FIELDS,
    responsePreview: JSON.stringify(CHANGE_CLASS_MASTER_SAMPLE_RESPONSE, null, 2),
    bodyTemplate: JSON.stringify(CHANGE_CLASS_MASTER_SAMPLE_PAYLOAD, null, 2), bodyRootKey: 'change',
  },
  {
    id: '11', name: 'Create Functional Location', description: 'Create a functional location in SAP', baseUrl: SAP_BASE,
    endpointPath: '/dam/func_location/funloc?sap-client=300', method: 'POST',
    authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
     status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: CREATE_FUNCTIONAL_LOCATION_FIELDS,
    bodyTemplate: JSON.stringify(CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD, null, 2),
    bodyRootKey: '',
    responsePreview: JSON.stringify(CREATE_FUNCTIONAL_LOCATION_SAMPLE_RESPONSE, null, 2),
  },
  {
    id: '13', name: 'Create Task List', description: 'Create a general task list in SAP', baseUrl: SAP_BASE,
    endpointPath: '/sap/opu/odata/sap/API_TASKLIST/TaskList?sap-client=100', method: 'POST',
    authType: 'Basic Auth', sapClient: '100', timeout: '30000', connectionMode: 'VPN Tunnel',
     status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: CREATE_TASK_LIST_FIELDS,
    responsePreview: '[{"MSGTXT":"General task list 199 created successfully","NUMBER":"200","STATUS":"TRUE"}]',
  },
  {
    id: '12', name: 'Change Functional Location', description: 'Update/change an existing functional location in SAP', baseUrl: '',
    endpointPath: '/dam/func_location/funloc?sap-client=300', method: 'PUT',
    authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
     status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: CHANGE_FUNCTIONAL_LOCATION_FIELDS,
    bodyTemplate: JSON.stringify(CHANGE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD, null, 2),
    bodyRootKey: '',
    responsePreview: JSON.stringify(CHANGE_FUNCTIONAL_LOCATION_SAMPLE_RESPONSE, null, 2),
  },
  {
    id: '6', name: 'Create Notification', description: 'Create a maintenance notification (DAM)', baseUrl: '',
    endpointPath: '/dam/notification/notification?sap-client=300', method: 'POST',
    authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
     status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: NOTIFICATION_DISPLAY_FIELDS,
    bodyTemplate: JSON.stringify(CREATE_NOTIFICATION_SAMPLE_PAYLOAD, null, 2),
    bodyRootKey: '',
    responsePreview: JSON.stringify(CREATE_NOTIFICATION_SAMPLE_RESPONSE, null, 2),
  },

  {
    id: '7', name: 'Change Notification', description: 'Update/change an existing maintenance notification (DAM)', baseUrl: '',
    endpointPath: '/dam/notification/notification?sap-client=300', method: 'PUT',
    authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
     status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
    fields: NOTIFICATION_DISPLAY_FIELDS,
    bodyTemplate: JSON.stringify(CHANGE_NOTIFICATION_SAMPLE_PAYLOAD, null, 2),
    bodyRootKey: '',
    responsePreview: JSON.stringify(CHANGE_NOTIFICATION_SAMPLE_RESPONSE, null, 2),
  },

];

/* ================================================================== */
/* Component                                                           */
/* ================================================================== */
import {
  saveSapConfigs, loadSapConfigs, RENDER_PROXY_URL,
  fetchSapConfigs, upsertSapConfig, deleteSapConfig, bulkInsertSapConfigs, type SapApiConfig,
  getActiveSapSystem, setActiveSapSystem, listSapSystems, resolveConfig, buildBodyTemplateJson, reconcileFieldsWithBodyTemplate,
  fetchSapSystems, fetchMiddlewareSettings,
} from '@/lib/sapConfig';

export default function SapIntegration() {
  const [configs, setConfigs] = useState<ApiConfig[]>(() => {
    const saved = loadSapConfigs();
    return saved.length > 0 ? (saved as unknown as ApiConfig[]) : [];
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingConfig, setEditingConfig] = useState<ApiConfig | null>(null);
  const [activeTab, setActiveTab] = useState('api-details');
  const [showPass, setShowPass] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResponse, setTestResponse] = useState('');
  const [testStatus, setTestStatus] = useState<number | null>(null);
  const [testTime, setTestTime] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [testRequestBody, setTestRequestBody] = useState('');
  const [activeSystem, setActiveSystem] = useState<string>(() => getActiveSapSystem());
  const [globalTab, setGlobalTab] = useState('apis');
  const [apiSearch, setApiSearch] = useState('');

  const systemOptions = Array.from(
    new Set([
      ...listSapSystems(),
      ...configs.map(c => (c.system || '').trim()).filter(Boolean),
    ])
  ).sort();

  // Validation for the Request tab's combined payload template.
  const bodyTemplateError = (() => {
    const raw = (editingConfig?.bodyTemplate ?? '').trim();
    if (!raw) return '';
    const parsed = parseRequestJson(raw);
    return parsed.ok === false ? parsed.message : '';
  })();

  const filteredConfigs = configs.filter(c => {
    const q = apiSearch.trim().toLowerCase();
    if (!q) return true;
    return `${c.name} ${c.endpointPath} ${(c as unknown as { description?: string }).description ?? ''}`.toLowerCase().includes(q);
  });


  const changeActiveSystem = (value: string) => {
    const next = value === '__all__' ? '' : value;
    setActiveSystem(next);
    setActiveSapSystem(next);
    toast.success(next ? `Active SAP system: ${next}` : 'Using all SAP systems');
  };

  /* ---- Keep global systems + middleware cache warm ---- */
  useEffect(() => {
    fetchSapSystems().catch(() => undefined);
    fetchMiddlewareSettings().catch(() => undefined);
  }, []);

  /* ---- Load from cloud on mount; seed defaults if empty ---- */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const fromCloud = await fetchSapConfigs();
        if (cancelled) return;
        if (fromCloud.length === 0) {
          // Seed defaults to cloud on first run
          try {
            await bulkInsertSapConfigs(INITIAL_CONFIGS);
            const seeded = await fetchSapConfigs();
            if (!cancelled) setConfigs(seeded as unknown as ApiConfig[]);
          } catch (e) {
            console.error('Seeding defaults failed:', e);
            if (!cancelled) setConfigs(INITIAL_CONFIGS);
          }
        } else {
          const missingConfigs = INITIAL_CONFIGS.filter(cfg =>
            (cfg.name === 'Create Work Order' && !fromCloud.some(existing => isCreateWorkOrderConfig(existing as unknown as ApiConfig))) ||
            (cfg.name === 'Order Confirmation' && !fromCloud.some(existing => isOrderConfirmationConfig(existing as unknown as ApiConfig))) ||
            (cfg.name === 'Order Confirmation Display' && !fromCloud.some(existing => isOrderConfirmationDisplayConfig(existing as unknown as ApiConfig))) ||
            (cfg.name === 'Display Functional Locations' && !fromCloud.some(existing => existing.name === 'Display Functional Locations')) ||
            (cfg.name === 'Display Work center' && !fromCloud.some(existing => existing.name === 'Display Work center')) ||
            (cfg.name === 'Class Master Display' && !fromCloud.some(existing => /class\s+master.*display|display.*class\s+master/i.test(existing.name))) ||
            (cfg.name === 'Create Class Master' && !fromCloud.some(existing => /create.*class\s+master|class\s+master.*create/i.test(existing.name))) ||
            (cfg.name === 'Change Class Master' && !fromCloud.some(existing => /change.*class\s+master|class\s+master.*change|update.*class\s+master/i.test(existing.name))) ||
            (cfg.name === 'Create Functional Location' && !fromCloud.some(existing => isCreateFunctionalLocationConfig(existing as unknown as ApiConfig))) ||
            (cfg.name === 'Create Task List' && !fromCloud.some(existing => isCreateTaskListConfig(existing as unknown as ApiConfig))) ||
            (cfg.name === 'Change Functional Location' && !fromCloud.some(existing => isChangeFunctionalLocationConfig(existing as unknown as ApiConfig)))
          );
          if (missingConfigs.length > 0) {
            if (missingConfigs.length) {
              await bulkInsertSapConfigs(missingConfigs);
              const refreshed = await fetchSapConfigs();
              if (!cancelled) setConfigs(refreshed as unknown as ApiConfig[]);
              return;
            }
          }
          setConfigs(fromCloud as unknown as ApiConfig[]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  /* ---- List actions ---- */
  const openNew = () => {
    const newConfig: ApiConfig = {
      id: createId(), name: '', system: activeSystem, module: '', description: '', baseUrl: '', endpointPath: '', method: 'GET',
      authType: 'Basic Auth', sapClient: '100', timeout: '30000', connectionMode: 'VPN Tunnel',
      status: 'Active', username: '', password: '', connectionModeUrl: '', connectionModePassword: '', fields: [], responsePreview: '',
      bodyTemplate: '', bodyRootKey: '',
    };
    setEditingConfig(newConfig);
    setActiveTab('api-details');
  };

  const openEdit = (cfg: ApiConfig) => {
    const createFunctionalLocationFields = isCreateFunctionalLocationConfig(cfg)
      ? reconcileFieldsWithBodyTemplate(
          cfg.fields,
          cfg.bodyTemplate || JSON.stringify(CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD),
          CREATE_FUNCTIONAL_LOCATION_FIELDS,
          cfg.bodyRootKey,
        ) as FieldMapping[]
      : cfg.fields;
    const configWithFunctionalLocationFields = isCreateFunctionalLocationConfig(cfg)
      ? { ...cfg, fields: createFunctionalLocationFields }
      : cfg;
    const configWithOrderConfirmationFields = isOrderConfirmationConfig(configWithFunctionalLocationFields) && !isOrderConfirmationDisplayConfig(configWithFunctionalLocationFields)
      ? {
          ...configWithFunctionalLocationFields,
          fields: reconcileFieldsWithBodyTemplate(
            configWithFunctionalLocationFields.fields,
            configWithFunctionalLocationFields.bodyTemplate || JSON.stringify(ORDER_CONFIRMATION_SAMPLE_PAYLOAD),
            ORDER_CONFIRMATION_FIELDS,
            configWithFunctionalLocationFields.bodyRootKey,
          ) as FieldMapping[],
        }
      : configWithFunctionalLocationFields;
    const normalizedConfig = isOrderConfirmationDisplayConfig(configWithOrderConfirmationFields) && configWithOrderConfirmationFields.fields.length === 0
      ? { ...configWithOrderConfirmationFields, fields: ORDER_CONFIRMATION_DISPLAY_FIELDS.map(f => ({ ...f })), responsePreview: configWithOrderConfirmationFields.responsePreview || JSON.stringify(ORDER_CONFIRMATION_FETCH_SAMPLE_RESPONSE, null, 2) }
      : isCreateWorkOrderConfig(configWithOrderConfirmationFields) && !hasCreateWorkOrderFields(configWithOrderConfirmationFields)
      ? { ...configWithOrderConfirmationFields, fields: CREATE_WORK_ORDER_FIELDS.map(f => ({ ...f })), responsePreview: configWithOrderConfirmationFields.responsePreview || JSON.stringify(CREATE_WORK_ORDER_SAMPLE_RESPONSE, null, 2) }
      : configWithOrderConfirmationFields.name === 'Display Functional Locations' && configWithOrderConfirmationFields.fields.length === 0
      ? { ...configWithOrderConfirmationFields, fields: DISPLAY_FUNCTIONAL_LOCATION_FIELDS.map(f => ({ ...f })), responsePreview: configWithOrderConfirmationFields.responsePreview || JSON.stringify(DISPLAY_FUNCTIONAL_LOCATION_SAMPLE_RESPONSE, null, 2) }
      : isChangeFunctionalLocationConfig(configWithOrderConfirmationFields) && configWithOrderConfirmationFields.fields.length === 0
      ? { ...configWithOrderConfirmationFields, fields: CHANGE_FUNCTIONAL_LOCATION_FIELDS.map(f => ({ ...f })), responsePreview: configWithOrderConfirmationFields.responsePreview || JSON.stringify(CHANGE_FUNCTIONAL_LOCATION_SAMPLE_RESPONSE, null, 2) }
      : isCreateTaskListConfig(configWithOrderConfirmationFields) && configWithOrderConfirmationFields.fields.length === 0
      ? { ...configWithOrderConfirmationFields, fields: CREATE_TASK_LIST_FIELDS.map(f => ({ ...f })), responsePreview: configWithOrderConfirmationFields.responsePreview || '[{"MSGTXT":"General task list 199 created successfully","NUMBER":"200","STATUS":"TRUE"}]' }
      : isWorkOrderLookupConfig(configWithOrderConfirmationFields) && configWithOrderConfirmationFields.fields.length === 0
      ? { ...configWithOrderConfirmationFields, fields: WORK_ORDER_LOOKUP_FIELDS.map(f => ({ ...f })) }
      : isChangeWorkOrderConfig(configWithOrderConfirmationFields) && configWithOrderConfirmationFields.fields.length === 0
      ? { ...configWithOrderConfirmationFields, fields: CHANGE_WORK_ORDER_FIELDS.map(f => ({ ...f })), responsePreview: configWithOrderConfirmationFields.responsePreview || '4000682   ORDER UPDATED SUCCESSFULLY' }
      : configWithOrderConfirmationFields;
    setEditingConfig({ ...normalizedConfig, fields: normalizedConfig.fields.map(f => ({ ...f })) });
    setActiveTab('api-details');
    // Pre-fill test body: the endpoint's own combined payload template wins,
    // otherwise fall back to the built-in sample payloads.
    if ((cfg.bodyTemplate || '').trim()) {
      setTestRequestBody(cfg.bodyTemplate as string);
    } else if (isChangeNotificationConfig(cfg)) {
      setTestRequestBody(JSON.stringify({
        CHANGE: {
          QMNUM: '000010000447',
          QMTXT: 'Sample Test',
          TPLNR: '1710-SPA-SAC-PLAR3-CLR2',
          EQUNR: '217100054',
          INGRP: '920',
          IWERK: '1710',
          GEWRK: '10000191',
          SWERK: '1710',
          MSAUS: 'X',
          QMNAM: 'Sandeep',
          PRIOK: '1',
          QMDAT: '2025-03-18',
          MZEIT: '00:00:00',
          STRMN: '2025-03-18',
          LTRMN: '2025-03-18',
          AUSVN: '',
          AUZTV: '',
          ITEMS: [{ QLFDPOS: '0001', FETXT: 'Test 1', OTGRP: 'YB-PMME1', OTEIL: 'ME02', FEGRP: 'YB-PMME1', FECOD: 'ME02' }],
        },
      }, null, 2));
    } else if (isCreateNotificationConfig(cfg)) {
      setTestRequestBody(JSON.stringify(CREATE_NOTIFICATION_SAMPLE_PAYLOAD, null, 2));
    } else if (isChangeEquipmentConfig(cfg)) {
      setTestRequestBody(JSON.stringify(CHANGE_EQUIPMENT_SAMPLE_PAYLOAD, null, 2));
    } else if (isCreateWorkOrderConfig(cfg)) {
      setTestRequestBody(JSON.stringify(loadCreateWorkOrderTemplate(), null, 2));
    } else if (isChangeWorkOrderConfig(cfg)) {
      setTestRequestBody(JSON.stringify(CHANGE_WORK_ORDER_SAMPLE_PAYLOAD, null, 2));
    } else if (isOrderConfirmationDisplayConfig(cfg)) {
      setTestRequestBody(JSON.stringify(ORDER_CONFIRMATION_FETCH_SAMPLE_PAYLOAD, null, 2));
    } else if (isWorkOrderLookupConfig(cfg)) {
      setTestRequestBody(JSON.stringify(WORK_ORDER_LOOKUP_SAMPLE_PAYLOAD, null, 2));
    } else if (isCreateFunctionalLocationConfig(cfg)) {
      setTestRequestBody(JSON.stringify(CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD, null, 2));
    } else if (isCreateTaskListConfig(cfg)) {
      setTestRequestBody(JSON.stringify(loadCreateTaskListTemplate(), null, 2));
    } else if (isChangeFunctionalLocationConfig(cfg)) {
      setTestRequestBody(JSON.stringify(CHANGE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD, null, 2));
    } else if (isOrderConfirmationConfig(cfg)) {
      setTestRequestBody(JSON.stringify(ORDER_CONFIRMATION_SAMPLE_PAYLOAD, null, 2));
    } else if (isStockLookupConfig(cfg)) {
      setTestRequestBody(JSON.stringify(loadLatestStockLookupPayload(), null, 2));
    } else {
      const body: Record<string, string> = {};
      cfg.fields.forEach(f => { if (f.sapParameter) body[f.sapParameter] = ''; });
      setTestRequestBody(JSON.stringify(body, null, 2));
    }
  };

  const saveConfig = async () => {
    if (!editingConfig) return;
    if (!editingConfig.name.trim()) { toast.error('API Name is required'); return; }
    if (bodyTemplateError) { toast.error(`Body template is not valid JSON: ${bodyTemplateError}`); return; }
    if (saving) return;
    setSaving(true);
    try {
      const previousId = editingConfig.id;
      const saved = await upsertSapConfig(editingConfig, previousId);
      const synced = await fetchSapConfigs();
      const next = synced.length > 0 ? synced : loadSapConfigs();
      setConfigs(next as unknown as ApiConfig[]);
      setEditingConfig(saved as unknown as ApiConfig);
      toast.success('API configuration saved');
    } catch (err) {
      console.error('Failed to save SAP config to cloud:', err);
      toast.error('Failed to save: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteSapConfig(deleteId);
      const next = configs.filter(c => c.id !== deleteId);
      setConfigs(next);
      saveSapConfigs(next as unknown as SapApiConfig[]);
      toast.success('Configuration deleted');
    } catch (err) {
      console.error('Failed to delete SAP config:', err);
      toast.error('Failed to delete: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setDeleteId(null);
    }
  };

  const toggleStatus = async (id: string) => {
    const target = configs.find(c => c.id === id);
    if (!target) return;
    const updated: ApiConfig = { ...target, status: (target.status === 'Active' ? 'Inactive' : 'Active') };
    // Optimistic UI
    const next = configs.map(c => (c.id === id ? updated : c));
    setConfigs(next);
    saveSapConfigs(next as unknown as SapApiConfig[]);
    try {
      await upsertSapConfig(updated);
    } catch (err) {
      console.error('Failed to persist status toggle:', err);
      toast.error('Failed to update status');
      // Revert
      setConfigs(configs);
      saveSapConfigs(configs as unknown as SapApiConfig[]);
    }
  };

  /* ---- Edit helpers ---- */
  const update = (patch: Partial<ApiConfig>) => setEditingConfig(prev => prev ? { ...prev, ...patch } : prev);

  const addField = () => {
    if (!editingConfig) return;
    update({ fields: [...editingConfig.fields, { id: createId(), uiFieldName: '', sapParameter: '', dataType: 'String', required: true }] });
  };
  const removeField = (fid: string) => {
    if (!editingConfig) return;
    update({ fields: editingConfig.fields.filter(f => f.id !== fid) });
  };
  const updateField = (fid: string, patch: Partial<FieldMapping>) => {
    if (!editingConfig) return;
    update({ fields: editingConfig.fields.map(f => f.id === fid ? { ...f, ...patch } : f) });
  };

  /* ---- Test API ---- */
  const runTest = async () => {
    if (!editingConfig) return;
    const resolved = resolveConfig(editingConfig as unknown as SapApiConfig) as unknown as ApiConfig;
    if (!resolved.baseUrl) { toast.error('Base URL is required — set it here or on the active SAP System'); return; }
    setIsTesting(true);
    setTestResponse('');
    setTestStatus(null);
    setTestTime(null);
    const start = performance.now();
    try {
      const sapUrl = `${resolved.baseUrl.replace(/\/$/, '')}${resolved.endpointPath}`;
      const method = isOrderConfirmationDisplayConfig(editingConfig) || isCreateFunctionalLocationConfig(editingConfig) ? 'POST' : (resolved.method || 'GET').toUpperCase();
      const sapHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
      if (resolved.authType === 'Basic Auth' && resolved.username && resolved.password) {
        sapHeaders['Authorization'] = `Basic ${btoa(`${resolved.username}:${resolved.password}`)}`;
      }

      // Route through proxy: connectionModeUrl = proxy URL, connectionModePassword = proxy secret
      const proxyUrl = resolved.connectionModeUrl ? `${resolved.connectionModeUrl.replace(/\/$/, '')}/proxy` : RENDER_PROXY_URL;
      const proxySecret = resolved.connectionModePassword || '';


      const proxyPayload: Record<string, unknown> = {
        url: sapUrl,
        method,
        headers: sapHeaders,
        timeout: parseInt(resolved.timeout) || 30000,
      };
      if (['POST', 'PUT', 'PATCH'].includes(method) || isWorkOrderLookupConfig(editingConfig)) {
        const parsedRequest = parseRequestJson(testRequestBody);
        if (parsedRequest.ok === false) {
          const message = `Request Body is not valid JSON: ${parsedRequest.message}`;
          setTestStatus(0);
          setTestTime(Math.round(performance.now() - start));
          setTestResponse(JSON.stringify({ error: message }, null, 2));
          toast.error(message);
          return;
        }
        proxyPayload.body = parsedRequest.value;
        if (isChangeEquipmentConfig(editingConfig)) {
          proxyPayload.body = normalizeChangeEquipmentPayload(proxyPayload.body);
          setTestRequestBody(JSON.stringify(proxyPayload.body, null, 2));
        } else if (isCreateNotificationConfig(editingConfig)) {
          proxyPayload.body = normalizeCreateNotificationPayload(proxyPayload.body);
          setTestRequestBody(JSON.stringify(proxyPayload.body, null, 2));
        } else if (isCreateWorkOrderConfig(editingConfig)) {
          proxyPayload.body = normalizeCreateWorkOrderPayload(proxyPayload.body);
          setTestRequestBody(JSON.stringify(proxyPayload.body, null, 2));
        } else if (isChangeWorkOrderConfig(editingConfig)) {
          proxyPayload.body = normalizeChangeWorkOrderPayload(proxyPayload.body);
          setTestRequestBody(JSON.stringify(proxyPayload.body, null, 2));
        } else if (isOrderConfirmationDisplayConfig(editingConfig)) {
          proxyPayload.body = normalizeOrderConfirmationFetchPayload(proxyPayload.body);
          setTestRequestBody(JSON.stringify(proxyPayload.body, null, 2));
        } else if (isWorkOrderLookupConfig(editingConfig)) {
          proxyPayload.body = normalizeWorkOrderLookupPayload(proxyPayload.body);
          setTestRequestBody(JSON.stringify(proxyPayload.body, null, 2));
        } else if (isChangeFunctionalLocationConfig(editingConfig)) {
          proxyPayload.body = normalizeChangeFunctionalLocationPayload(proxyPayload.body);
          setTestRequestBody(JSON.stringify(proxyPayload.body, null, 2));
        } else if (isCreateFunctionalLocationConfig(editingConfig)) {
          proxyPayload.body = normalizeCreateFunctionalLocationPayload(proxyPayload.body);
          setTestRequestBody(JSON.stringify(proxyPayload.body, null, 2));
        } else if (isCreateTaskListConfig(editingConfig)) {
          proxyPayload.body = normalizeCreateTaskListPayload(proxyPayload.body);
          setTestRequestBody(JSON.stringify(proxyPayload.body, null, 2));
        } else if (isOrderConfirmationConfig(editingConfig)) {
          proxyPayload.body = normalizeOrderConfirmationPayload(proxyPayload.body);
          setTestRequestBody(JSON.stringify(proxyPayload.body, null, 2));
        }
      }

      const elapsed = Math.round(performance.now() - start);
      const sapConfig = resolved as unknown as SapApiConfig;
      const result = isChangeNotificationConfig(editingConfig) && ['POST', 'PUT', 'PATCH'].includes(method)
        ? await callChangeNotification(sapConfig, proxyPayload.body)
        : isCreateNotificationConfig(editingConfig) && ['POST', 'PUT', 'PATCH'].includes(method)
        ? await callCreateNotification(sapConfig, proxyPayload.body)
        : isChangeEquipmentConfig(editingConfig) && ['POST', 'PUT', 'PATCH'].includes(method)
        ? await callChangeEquipment(sapConfig, proxyPayload.body)
        : isCreateWorkOrderConfig(editingConfig) && ['POST', 'PUT', 'PATCH'].includes(method)
        ? await callCreateWorkOrder(sapConfig, proxyPayload.body)
        : isChangeWorkOrderConfig(editingConfig) && ['POST', 'PUT', 'PATCH'].includes(method)
        ? await callChangeWorkOrder(sapConfig, proxyPayload.body)
        : isOrderConfirmationDisplayConfig(editingConfig) && ['POST', 'PUT', 'PATCH'].includes(method)
        ? await callOrderConfirmationDetails(sapConfig, proxyPayload.body)
        : isWorkOrderLookupConfig(editingConfig)
        ? await callWorkOrderLookup(sapConfig, proxyPayload.body)
        : isChangeFunctionalLocationConfig(editingConfig) && ['POST', 'PUT', 'PATCH'].includes(method)
        ? await callChangeFunctionalLocation(sapConfig, proxyPayload.body)
        : isCreateFunctionalLocationConfig(editingConfig) && ['POST', 'PUT', 'PATCH'].includes(method)
        ? await callCreateFunctionalLocation(sapConfig, proxyPayload.body)
        : isCreateTaskListConfig(editingConfig) && ['POST', 'PUT', 'PATCH'].includes(method)
        ? await callCreateTaskList(sapConfig, proxyPayload.body)
        : isOrderConfirmationConfig(editingConfig) && ['POST', 'PUT', 'PATCH'].includes(method)
        ? await callOrderConfirmation(sapConfig, proxyPayload.body)
        : await (async () => {
            const res = await fetch(proxyUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-proxy-secret': proxySecret,
              },
              body: JSON.stringify(proxyPayload),
            });
            const json = await res.json();
            return { ...json, status: json.status || res.status };
          })();
      const statusCode = result.status;
      const responseBody = typeof result.body === 'string' ? result.body.trim() : JSON.stringify(result.body ?? '').trim();
      const workOrderDisplayMessage = isChangeWorkOrderConfig(editingConfig) && statusCode >= 200 && statusCode < 300
        ? formatChangeWorkOrderSuccessMessage(result.body, proxyPayload.body)
        : '';
      const orderConfirmationDisplayMessage = isOrderConfirmationConfig(editingConfig) && statusCode >= 200 && statusCode < 300
        ? formatOrderConfirmationSuccessMessage(result.body, proxyPayload.body)
        : '';
      const createWorkOrderDisplayMessage = isCreateWorkOrderConfig(editingConfig) && statusCode >= 200 && statusCode < 300
        ? String(('displayMessage' in result ? result.displayMessage : '') || '')
        : '';
      setTestStatus(statusCode);
      setTestTime(elapsed);
      try { setTestResponse(JSON.stringify(JSON.parse(result.body), null, 2)); } catch { setTestResponse(createWorkOrderDisplayMessage || orderConfirmationDisplayMessage || workOrderDisplayMessage || result.body || JSON.stringify(result, null, 2)); }
      if (isChangeEquipmentConfig(editingConfig) && statusCode >= 500 && /required entry fields/i.test(responseBody)) {
        const hint = 'SAP says required entry fields are missing. For Change Equipment, the request body must be { "CHANGE": { "EQUNR", "EQTYP", "EQART", "IWERK", "KTX01", "SWERK", "PMLOC", "KOSTL", "BUKRS" } }. Click Edit on this config again to load the correct sample body, then Send Request.';
        setTestResponse(`${responseBody}\n\n${hint}`);
        toast.error(hint);
        return;
      }
      const business = isChangeWorkOrderConfig(editingConfig)
        ? getSapWorkOrderBusinessResult(result.body)
        : isCreateWorkOrderConfig(editingConfig)
        ? getSapCreateWorkOrderBusinessResult(result.body)
        : isOrderConfirmationConfig(editingConfig)
        ? getSapOrderConfirmationBusinessResult(result.body)
        : isChangeEquipmentConfig(editingConfig)
        ? getSapEquipmentBusinessResult(result.body)
        : isCreateNotificationConfig(editingConfig)
        ? getSapCreateNotificationBusinessResult(result.body)
        : isChangeFunctionalLocationConfig(editingConfig)
        ? getSapFunctionalLocationChangeBusinessResult(result.body)
        : isCreateFunctionalLocationConfig(editingConfig)
        ? getCreateFunctionalLocationBusinessResult(result.body)
        : isCreateTaskListConfig(editingConfig)
        ? getSapCreateTaskListBusinessResult(result.body)
        : getSapBusinessResult(result.body);
      if (isChangeNotificationConfig(editingConfig) && statusCode >= 200 && statusCode < 300 && !business.failed && proxyPayload.body) {
        localStorage.setItem(CHANGE_NOTIFICATION_TEMPLATE_KEY, JSON.stringify(proxyPayload.body));
      }
      if (isCreateNotificationConfig(editingConfig) && statusCode >= 200 && statusCode < 300 && !business.failed && proxyPayload.body) {
        saveCreateNotificationTemplate(proxyPayload.body);
      }
      if (isChangeEquipmentConfig(editingConfig) && statusCode >= 200 && statusCode < 300 && !business.failed && proxyPayload.body) {
        localStorage.setItem(CHANGE_EQUIPMENT_TEMPLATE_KEY, JSON.stringify(proxyPayload.body));
      }
      if (isCreateWorkOrderConfig(editingConfig) && statusCode >= 200 && statusCode < 300 && !business.failed && proxyPayload.body) {
        saveCreateWorkOrderTemplate(proxyPayload.body, result.body);
      }
      if (isChangeWorkOrderConfig(editingConfig) && statusCode >= 200 && statusCode < 300 && !business.failed && proxyPayload.body) {
        localStorage.setItem(CHANGE_WORK_ORDER_TEMPLATE_KEY, JSON.stringify(proxyPayload.body));
      }
      if (isOrderConfirmationConfig(editingConfig) && statusCode >= 200 && statusCode < 300 && !business.failed && proxyPayload.body) {
        localStorage.setItem(ORDER_CONFIRMATION_TEMPLATE_KEY, JSON.stringify(proxyPayload.body));
      }
      if (isChangeFunctionalLocationConfig(editingConfig) && statusCode >= 200 && statusCode < 300 && !business.failed && proxyPayload.body) {
        localStorage.setItem(CHANGE_FUNCTIONAL_LOCATION_TEMPLATE_KEY, JSON.stringify(proxyPayload.body));
      }
      if (isCreateTaskListConfig(editingConfig) && statusCode >= 200 && statusCode < 300 && !business.failed && proxyPayload.body) {
        saveCreateTaskListTemplate(proxyPayload.body);
      }
      if (isStockLookupConfig(editingConfig) && statusCode >= 200 && statusCode < 300 && !business.failed && proxyPayload.body) {
        saveLatestStockLookupPayload(proxyPayload.body);
      }
      if (business.failed) toast.error(business.message || 'SAP returned an error response');
      else if (isChangeNotificationConfig(editingConfig) && statusCode >= 200 && statusCode < 300 && !responseBody) toast.error(`Change Notification reached the proxy with ${method}, but SAP returned an empty body. Check that the configured method/endpoint is the real IW22 change API.`);
      else if (statusCode >= 200 && statusCode < 300) toast.success(createWorkOrderDisplayMessage || orderConfirmationDisplayMessage || workOrderDisplayMessage || business.message || `Success — ${statusCode}`);
      else toast.error(`Error — ${statusCode}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Network error';
      setTestTime(Math.round(performance.now() - start));
      setTestStatus(0);
      setTestResponse(JSON.stringify({ error: message }, null, 2));
      toast.error('Request failed');
    } finally {
      setIsTesting(false);
    }
  };

  /* ================================================================ */
  /* LIST VIEW                                                         */
  /* ================================================================ */
  if (!editingConfig) {
    return (
      <div className="space-y-6 p-6 max-w-[1400px] mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight">SAP API Settings</h1>
            <p className="text-sm text-muted-foreground">Global SAP connectivity — endpoints, systems and middleware used across every screen.</p>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-xs text-muted-foreground whitespace-nowrap">Active SAP System</Label>
            <Select value={activeSystem || '__all__'} onValueChange={changeActiveSystem}>
              <SelectTrigger className="w-[160px] h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All systems</SelectItem>
                {systemOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Tabs value={globalTab} onValueChange={setGlobalTab}>
          <TabsList>
            <TabsTrigger value="apis" className="gap-1.5"><Globe className="h-3.5 w-3.5" /> APIs</TabsTrigger>
            <TabsTrigger value="systems" className="gap-1.5"><Server className="h-3.5 w-3.5" /> SAP Systems</TabsTrigger>
            <TabsTrigger value="middleware" className="gap-1.5"><Network className="h-3.5 w-3.5" /> Middleware Configuration</TabsTrigger>
          </TabsList>

          {/* ---------------- APIs ---------------- */}
          <TabsContent value="apis" className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={apiSearch}
                  onChange={e => setApiSearch(e.target.value)}
                  placeholder="Search endpoints…"
                  className="pl-9"
                />
              </div>
              <Button className="gap-2" onClick={openNew}><Plus className="h-4 w-4" /> Add API Configuration</Button>
            </div>

            {loading && (
              <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading SAP configurations…
              </div>
            )}

            {!loading && (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredConfigs.map(cfg => (
                  <Card key={cfg.id} className="flex flex-col hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-sm font-semibold leading-snug">{cfg.name || 'Untitled endpoint'}</CardTitle>
                        <Badge className={`font-mono text-[10px] border shrink-0 ${METHOD_COLORS[cfg.method] || ''}`}>{cfg.method}</Badge>
                      </div>
                      <CardDescription className="text-xs line-clamp-2 min-h-[2rem]">
                        {(cfg as unknown as { description?: string }).description || 'No description provided.'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 space-y-3">
                      <p className="font-mono text-[11px] text-muted-foreground break-all line-clamp-2">
                        {cfg.endpointPath || cfg.baseUrl || 'Inherits base URL from active system'}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {cfg.system && <Badge variant="outline" className="font-mono text-[10px]">{cfg.system}</Badge>}
                        <Badge variant="outline" className="text-[10px]">{cfg.authType === 'Basic Auth' ? 'Basic' : 'OAuth'}</Badge>
                        <Badge
                          variant={cfg.status === 'Active' ? 'default' : 'secondary'}
                          className={`text-[10px] ${cfg.status === 'Active' ? 'bg-emerald-600 hover:bg-emerald-700 text-primary-foreground' : ''}`}
                        >
                          {cfg.status}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t">
                        <div className="flex items-center gap-2 pt-2">
                          <span className="text-[11px] text-muted-foreground">Enabled</span>
                          <Switch checked={cfg.status === 'Active'} onCheckedChange={() => toggleStatus(cfg.id)} />
                        </div>
                        <div className="flex items-center gap-1 pt-2">
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(cfg)} title="Edit"><Pencil className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => { openEdit(cfg); setActiveTab('test-api'); }} title="Test"><Play className="h-4 w-4 text-primary" /></Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setDeleteId(cfg.id)} title="Delete"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {filteredConfigs.length === 0 && (
                  <Card className="sm:col-span-2 xl:col-span-3">
                    <CardContent className="py-12 text-center text-sm text-muted-foreground">
                      {configs.length === 0
                        ? 'No API configurations yet. Click "Add API Configuration" to get started.'
                        : 'No endpoints match your search.'}
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>

          {/* ---------------- SAP Systems ---------------- */}
          <TabsContent value="systems" className="mt-6">
            <SapSystemsTab onChanged={() => setActiveSystem(getActiveSapSystem())} />
          </TabsContent>

          {/* ---------------- Middleware ---------------- */}
          <TabsContent value="middleware" className="mt-6">
            <MiddlewareTab />
          </TabsContent>
        </Tabs>

        {/* Delete confirmation */}
        <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Configuration</DialogTitle>
              <DialogDescription>Are you sure you want to delete this API configuration? This action cannot be undone.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
              <Button variant="destructive" onClick={confirmDelete}>Delete</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }


  /* ================================================================ */
  /* DETAIL / EDIT VIEW                                                */
  /* ================================================================ */
  return (
    <div className="space-y-6 p-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button size="icon" variant="ghost" onClick={() => setEditingConfig(null)}><ArrowLeft className="h-5 w-5" /></Button>
          <h1 className="text-2xl font-bold text-foreground">{editingConfig.name || 'New API Configuration'}</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Active</span>
            <Switch checked={editingConfig.status === 'Active'} onCheckedChange={v => update({ status: v ? 'Active' : 'Inactive' })} />
          </div>
          <Button type="button" variant="outline" className="gap-2" onClick={() => { setActiveTab('test-api'); runTest(); }}><Play className="h-4 w-4" /> Test</Button>
          <Button type="button" className="gap-2" onClick={saveConfig} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="api-details">API Details</TabsTrigger>
          <TabsTrigger value="request">Request</TabsTrigger>
          <TabsTrigger value="response">Response</TabsTrigger>
          <TabsTrigger value="credentials">Credentials</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
          <TabsTrigger value="test-api">Test API</TabsTrigger>
        </TabsList>

        {/* ---- API Details ---- */}
        <TabsContent value="api-details" className="mt-6 space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input value={editingConfig.name} onChange={e => update({ name: e.target.value })} placeholder="e.g. eNFA Report" />
            </div>
            <div className="space-y-1.5">
              <Label>Module</Label>
              <Select value={editingConfig.module ?? ''} onValueChange={v => update({ module: v })}>
                <SelectTrigger><SelectValue placeholder="Select module" /></SelectTrigger>
                <SelectContent>
                  {MODULE_OPTIONS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea value={editingConfig.description} onChange={e => update({ description: e.target.value })} placeholder="Describe this API endpoint…" rows={3} />
          </div>
          <div className="space-y-1.5">
            <Label>Endpoint Path or URL</Label>
            <Input value={editingConfig.endpointPath} onChange={e => update({ endpointPath: e.target.value })} placeholder="/e-nfa/enfa_report/create" />
            <p className="text-[11px] text-muted-foreground">Use a relative path (starting with /) to inherit the host from the selected SAP system — the SAP client is appended automatically. A full http(s):// URL is also accepted.</p>
          </div>
          <div className="space-y-1.5">
            <Label>SAP system</Label>
            <Select value={editingConfig.system ?? ''} onValueChange={v => update({ system: v.toUpperCase() })}>
              <SelectTrigger><SelectValue placeholder="Select SAP system" /></SelectTrigger>
              <SelectContent>
                {systemOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>HTTP method</Label>
              <Select value={editingConfig.method} onValueChange={v => update({ method: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Auth type</Label>
              <Select value={editingConfig.authType} onValueChange={v => update({ authType: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Basic Auth">Basic</SelectItem>
                  <SelectItem value="OAuth 2.0">OAuth 2.0</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </TabsContent>

        {/* ---- Request (field mappings) ---- */}
        <TabsContent value="request" className="mt-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Map UI fields to SAP request parameters.</p>
            <Button type="button" className="gap-2" onClick={addField}><Plus className="h-4 w-4" /> Add Field</Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>UI Field Name</TableHead>
                <TableHead>SAP Parameter</TableHead>
                <TableHead className="w-40">Data Type</TableHead>
                <TableHead className="w-24">Required</TableHead>
                <TableHead className="w-16" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {editingConfig.fields.map(f => (
                <TableRow key={f.id}>
                  <TableCell><Input value={f.uiFieldName} onChange={e => updateField(f.id, { uiFieldName: e.target.value })} placeholder="Field name" /></TableCell>
                  <TableCell><Input value={f.sapParameter} onChange={e => updateField(f.id, { sapParameter: e.target.value })} placeholder="SAP parameter" /></TableCell>
                  <TableCell>
                    <Select value={f.dataType} onValueChange={v => updateField(f.id, { dataType: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {['String', 'Integer', 'Decimal', 'Boolean', 'Date', 'DateTime'].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell><Switch checked={f.required} onCheckedChange={v => updateField(f.id, { required: v })} /></TableCell>
                  <TableCell><Button type="button" size="icon" variant="ghost" onClick={() => removeField(f.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
                </TableRow>
              ))}
              {editingConfig.fields.length === 0 && (
                <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">No fields mapped yet. Click "Add Field" to start.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>

          <Separator className="my-6" />

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Payload root key <span className="text-[11px] font-normal text-muted-foreground">(optional)</span></Label>
              <Input
                value={editingConfig.bodyRootKey ?? ''}
                onChange={e => update({ bodyRootKey: e.target.value })}
                placeholder="report / CHANGE / IS_INPUT"
              />
              <p className="text-[11px] text-muted-foreground">All mapped parameters are wrapped in this single object. Leave blank for a flat payload.</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Body template (JSON)</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => {
                    const bodyTemplate = editingConfig.bodyTemplate || (
                      isCreateFunctionalLocationConfig(editingConfig)
                        ? JSON.stringify(CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD)
                        : ''
                    );
                    const parsed = parseRequestJson(bodyTemplate);
                    if (parsed.ok === false) {
                      toast.error(`Invalid JSON: ${parsed.message}`);
                      return;
                    }
                    const fields = reconcileFieldsWithBodyTemplate(
                      editingConfig.fields,
                      JSON.stringify(parsed.value),
                      isCreateFunctionalLocationConfig(editingConfig) ? CREATE_FUNCTIONAL_LOCATION_FIELDS : [],
                      editingConfig.bodyRootKey,
                    ) as FieldMapping[];
                    const next = buildBodyTemplateJson(fields, editingConfig.bodyRootKey, editingConfig.bodyTemplate);
                    update({ fields, bodyTemplate: next });
                    toast.success('Body template generated from mapped fields');
                  }}
                >
                  <Plus className="h-3.5 w-3.5" /> Generate from fields
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const parsed = parseRequestJson(editingConfig.bodyTemplate ?? '');
                    if (parsed.ok === false) { toast.error(`Invalid JSON: ${parsed.message}`); return; }
                    update({ bodyTemplate: JSON.stringify(parsed.value, null, 2) });
                  }}
                >
                  Format
                </Button>
              </div>
            </div>
            <Textarea
              value={editingConfig.bodyTemplate ?? ''}
              onChange={e => update({ bodyTemplate: e.target.value })}
              className="font-mono text-xs min-h-[260px] bg-muted/30"
              placeholder={'{\n  "report": {\n    "plant_from": ""\n  }\n}'}
            />
            {bodyTemplateError && (
              <p className="text-[11px] text-destructive">Invalid JSON: {bodyTemplateError}</p>
            )}
            <p className="text-[11px] text-muted-foreground">
              Every required SAP field lives in this one object — the app sends it as a single request.
            </p>
          </div>

          <Separator />

          <div className="flex justify-end">
            <Button
              type="button"
              className="gap-2"
              disabled={saving || !!bodyTemplateError}
              onClick={saveConfig}
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving…' : 'Save request'}
            </Button>
          </div>
        </TabsContent>

        {/* ---- Response ---- */}
        <TabsContent value="response" className="mt-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Preview or paste expected SAP response structure.</p>
            <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => { navigator.clipboard.writeText(editingConfig.responsePreview); toast.success('Copied'); }}><Copy className="h-3.5 w-3.5" /> Copy</Button>
          </div>
          <Textarea
            value={editingConfig.responsePreview}
            onChange={e => update({ responsePreview: e.target.value })}
            className="font-mono text-xs min-h-[360px] bg-muted/30"
            placeholder='Paste sample response JSON here…'
          />
        </TabsContent>

        {/* ---- Credentials ---- */}
        <TabsContent value="credentials" className="mt-6 space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Username</Label>
              <Input value={editingConfig.username} onChange={e => update({ username: e.target.value })} placeholder="SAP_USER" />
            </div>
            <div className="space-y-1.5">
              <Label>Password</Label>
              <div className="relative">
                <Input
                  type={showPass ? 'text' : 'password'}
                  value={editingConfig.password}
                  onChange={e => update({ password: e.target.value })}
                  placeholder="••••••••"
                  className="pr-10"
                />
                <Button type="button" size="icon" variant="ghost" className="absolute right-0 top-0 h-full w-10" onClick={() => setShowPass(p => !p)}>
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </div>
          {editingConfig.authType === 'OAuth 2.0' && (
            <>
              <Separator />
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-1.5"><Label>Client ID</Label><Input placeholder="OAuth Client ID" /></div>
                <div className="space-y-1.5"><Label>Client Secret</Label><Input type="password" placeholder="••••••••" /></div>
                <div className="space-y-1.5 sm:col-span-2"><Label>Token URL</Label><Input placeholder="https://sap-server/sap/bc/sec/oauth2/token" /></div>
              </div>
            </>
          )}
        </TabsContent>

        {/* ---- Settings ---- */}
        <TabsContent value="settings" className="mt-6 space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Base URL <span className="text-[11px] font-normal text-muted-foreground">(optional override)</span></Label>
              <Input value={editingConfig.baseUrl} onChange={e => update({ baseUrl: e.target.value })} placeholder="Inherits from active SAP System" />
              <p className="text-[11px] text-muted-foreground">Leave blank to inherit the host from the SAP Systems tab.</p>
            </div>
            <div className="space-y-1.5">
              <Label>Timeout (ms)</Label>
              <Input value={editingConfig.timeout} onChange={e => update({ timeout: e.target.value })} placeholder="30000" />
            </div>
            <div className="space-y-1.5">
              <Label>Connection Mode</Label>
              <Select value={editingConfig.connectionMode} onValueChange={v => {
                const defaults = CONNECTION_MODE_DEFAULTS[v];
                if (defaults) {
                  update({ connectionMode: v, baseUrl: defaults.baseUrl, username: defaults.username, password: defaults.password, connectionModeUrl: defaults.connectionModeUrl, connectionModePassword: defaults.connectionModePassword });
                  toast.info(`Auto-filled URL & credentials for ${v} mode`);
                } else {
                  update({ connectionMode: v });
                }
              }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="VPN Tunnel">VPN Tunnel</SelectItem>
                  <SelectItem value="Direct">Direct</SelectItem>
                  <SelectItem value="Cloud Connector">Cloud Connector</SelectItem>
                  <SelectItem value="Proxy Tunnel">Proxy Tunnel</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Connection Mode URL</Label>
              <Input value={editingConfig.connectionModeUrl} onChange={e => update({ connectionModeUrl: e.target.value })} placeholder="https://connection-mode.company.com" />
            </div>
            <div className="space-y-1.5">
              <Label>Connection Mode Password</Label>
              <Input type="password" value={editingConfig.connectionModePassword} onChange={e => update({ connectionModePassword: e.target.value })} placeholder="••••••••" />
            </div>
            <div className="space-y-1.5">
              <Label>SAP Client</Label>
              <Input value={editingConfig.sapClient} onChange={e => update({ sapClient: e.target.value })} placeholder="100" />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <div className="flex items-center gap-2 pt-2">
                <Switch checked={editingConfig.status === 'Active'} onCheckedChange={v => update({ status: v ? 'Active' : 'Inactive' })} />
                <span className="text-sm">{editingConfig.status}</span>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* ---- Test API ---- */}
        <TabsContent value="test-api" className="mt-6 space-y-4">
          <div className="flex items-center gap-2">
            <Badge className={`font-mono text-xs border ${METHOD_COLORS[editingConfig.method] || ''}`}>{editingConfig.method}</Badge>
            <code className="flex-1 text-xs bg-muted/50 rounded px-3 py-2 truncate">{editingConfig.baseUrl}{editingConfig.endpointPath}</code>
            <Button type="button" className="gap-2" onClick={runTest} disabled={isTesting}>
              {isTesting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {isTesting ? 'Sending…' : 'Send Request'}
            </Button>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Request Body</CardTitle></CardHeader>
              <CardContent>
                <Textarea
                  value={testRequestBody}
                  onChange={e => setTestRequestBody(e.target.value)}
                  className="font-mono text-xs min-h-[240px] bg-muted/30"
                  placeholder='Paste your JSON request body here...'
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Response</CardTitle>
                  <div className="flex items-center gap-2">
                    {testStatus !== null && (
                      <Badge className={testStatus >= 200 && testStatus < 300 ? 'bg-emerald-500/15 text-emerald-700' : 'bg-red-500/15 text-red-700'}>
                        {testStatus === 0 ? 'Error' : testStatus}
                      </Badge>
                    )}
                    {testTime !== null && <span className="text-[10px] text-muted-foreground">{testTime} ms</span>}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Textarea value={testResponse} readOnly className="font-mono text-xs min-h-[240px] bg-muted/30" placeholder="Response will appear here…" />
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
