import { useState } from 'react';
import {
  Globe, Key, Send, FileJson, FileOutput, ChevronDown, Plus, Trash2,
  CheckCircle2, XCircle, Loader2, Copy, Eye, EyeOff,
} from 'lucide-react';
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

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */
interface Header { key: string; value: string; enabled: boolean }

interface SavedEndpoint {
  id: string;
  name: string;
  method: string;
  url: string;
  description: string;
  module: string;
}

/* ------------------------------------------------------------------ */
/* Static data                                                         */
/* ------------------------------------------------------------------ */
const SAP_ENDPOINTS: SavedEndpoint[] = [
  { id: '1', name: 'Get Work Orders', method: 'GET', url: '/sap/opu/odata/sap/API_MAINTORDER/MaintenanceOrder', description: 'Retrieve all PM work orders', module: 'PM' },
  { id: '2', name: 'Create Work Order', method: 'POST', url: '/sap/opu/odata/sap/API_MAINTORDER/MaintenanceOrder', description: 'Create a new PM work order', module: 'PM' },
  { id: '3', name: 'Get Notifications', method: 'GET', url: '/sap/opu/odata/sap/API_MAINTNOTIFICATION/MaintenanceNotification', description: 'Retrieve maintenance notifications', module: 'PM' },
  { id: '4', name: 'Get Equipment', method: 'GET', url: '/sap/opu/odata/sap/API_EQUIPMENT/Equipment', description: 'Retrieve equipment master data', module: 'PM' },
  { id: '5', name: 'Get Functional Locations', method: 'GET', url: '/sap/opu/odata/sap/API_FUNCTIONALLOCATION/FunctionalLocation', description: 'Retrieve functional location hierarchy', module: 'PM' },
  { id: '6', name: 'Get Measuring Points', method: 'GET', url: '/sap/opu/odata/sap/API_MEASURINGPOINT/MeasuringPoint', description: 'Retrieve measuring points', module: 'PM' },
  { id: '7', name: 'Create Notification', method: 'POST', url: '/sap/opu/odata/sap/API_MAINTNOTIFICATION/MaintenanceNotification', description: 'Create a maintenance notification', module: 'PM' },
  { id: '8', name: 'Get BOM', method: 'GET', url: '/sap/opu/odata/sap/API_BILL_OF_MATERIAL_SRV/MaterialBOM', description: 'Retrieve bill of materials', module: 'PM' },
];

const METHOD_COLORS: Record<string, string> = {
  GET: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  POST: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  PUT: 'bg-blue-500/15 text-blue-700 dark:text-blue-400',
  PATCH: 'bg-purple-500/15 text-purple-700 dark:text-purple-400',
  DELETE: 'bg-red-500/15 text-red-700 dark:text-red-400',
};

const SAMPLE_REQUEST = `{
  "MaintenanceOrder": "",
  "MaintenanceOrderType": "PM01",
  "OrderDescription": "Pump seal replacement",
  "MaintenancePlanningPlant": "1000",
  "FunctionalLocation": "FL-PUMP-01",
  "Equipment": "EQ-1001",
  "Priority": "2",
  "MaintPriority": "High"
}`;

const SAMPLE_RESPONSE = `{
  "d": {
    "results": [
      {
        "MaintenanceOrder": "000004001234",
        "MaintenanceOrderType": "PM01",
        "OrderDescription": "Pump seal replacement",
        "OrderStatus": "REL",
        "Priority": "2",
        "FunctionalLocation": "FL-PUMP-01",
        "Equipment": "EQ-1001",
        "StartDate": "/Date(1709251200000)/",
        "EndDate": "/Date(1709510400000)/"
      }
    ]
  }
}`;

/* ================================================================== */
/* Component                                                           */
/* ================================================================== */
export default function SapIntegration() {
  const [activeTab, setActiveTab] = useState('api-details');

  // API details
  const [selectedEndpoint, setSelectedEndpoint] = useState<SavedEndpoint | null>(SAP_ENDPOINTS[0]);
  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState(SAP_ENDPOINTS[0].url);

  // Request
  const [requestBody, setRequestBody] = useState(SAMPLE_REQUEST);
  const [headers, setHeaders] = useState<Header[]>([
    { key: 'Content-Type', value: 'application/json', enabled: true },
    { key: 'Accept', value: 'application/json', enabled: true },
    { key: 'X-CSRF-Token', value: 'Fetch', enabled: true },
    { key: 'sap-client', value: '100', enabled: true },
  ]);

  // Response
  const [responseBody, setResponseBody] = useState(SAMPLE_RESPONSE);
  const [responseStatus, setResponseStatus] = useState<number | null>(null);
  const [responseTime, setResponseTime] = useState<number | null>(null);

  // Credentials
  const [sapHost, setSapHost] = useState('');
  const [sapPort, setSapPort] = useState('443');
  const [sapClient, setSapClient] = useState('100');
  const [sapUser, setSapUser] = useState('');
  const [sapPass, setSapPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authType, setAuthType] = useState('basic');

  // Testing
  const [isTesting, setIsTesting] = useState(false);

  /* helpers */
  const selectEndpoint = (ep: SavedEndpoint) => {
    setSelectedEndpoint(ep);
    setMethod(ep.method);
    setUrl(ep.url);
    if (ep.method === 'POST') setRequestBody(SAMPLE_REQUEST);
  };

  const addHeader = () => setHeaders(h => [...h, { key: '', value: '', enabled: true }]);
  const removeHeader = (i: number) => setHeaders(h => h.filter((_, idx) => idx !== i));
  const updateHeader = (i: number, field: keyof Header, val: string | boolean) =>
    setHeaders(h => h.map((hdr, idx) => (idx === i ? { ...hdr, [field]: val } : hdr)));

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  const runTest = async () => {
    if (!sapHost) { toast.error('Please configure SAP host in Credentials tab first'); return; }
    setIsTesting(true);
    setResponseStatus(null);
    setResponseTime(null);
    setResponseBody('');

    const start = performance.now();

    try {
      // Build full URL
      const fullUrl = `https://${sapHost}:${sapPort}${url}?sap-client=${sapClient}&$format=json`;
      const activeHeaders: Record<string, string> = {};
      headers.filter(h => h.enabled && h.key).forEach(h => { activeHeaders[h.key] = h.value; });

      if (authType === 'basic' && sapUser && sapPass) {
        activeHeaders['Authorization'] = `Basic ${btoa(`${sapUser}:${sapPass}`)}`;
      }

      const fetchOpts: RequestInit = { method, headers: activeHeaders };
      if (['POST', 'PUT', 'PATCH'].includes(method)) fetchOpts.body = requestBody;

      const res = await fetch(fullUrl, fetchOpts);
      const elapsed = Math.round(performance.now() - start);
      const text = await res.text();

      setResponseStatus(res.status);
      setResponseTime(elapsed);
      try { setResponseBody(JSON.stringify(JSON.parse(text), null, 2)); } catch { setResponseBody(text); }

      if (res.ok) toast.success(`API call successful — ${res.status}`);
      else toast.error(`API returned ${res.status}`);
    } catch (err: any) {
      const elapsed = Math.round(performance.now() - start);
      setResponseTime(elapsed);
      setResponseStatus(0);
      setResponseBody(JSON.stringify({ error: err.message || 'Network error — check CORS / connectivity' }, null, 2));
      toast.error('API call failed — see Response tab');
    } finally {
      setIsTesting(false);
      setActiveTab('response');
    }
  };

  /* ---------------------------------------------------------------- */
  return (
    <div className="space-y-6 p-6 max-w-[1400px] mx-auto">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-primary/10"><Globe className="h-6 w-6 text-primary" /></div>
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">SAP Integration</h1>
          <p className="text-sm text-muted-foreground">Configure, test, and manage SAP OData API connections</p>
        </div>
      </div>

      {/* Connection status bar */}
      <Card>
        <CardContent className="py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              {sapHost ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-muted-foreground" />}
              <span className="text-sm font-medium">{sapHost ? `Connected to ${sapHost}` : 'Not connected'}</span>
            </div>
            <Badge variant="outline" className="text-xs">SAP Client: {sapClient}</Badge>
            <Badge variant="outline" className="text-xs">Auth: {authType === 'basic' ? 'Basic Auth' : 'OAuth 2.0'}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">{SAP_ENDPOINTS.length} Endpoints</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Main tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="api-details" className="gap-1.5 text-xs"><Globe className="h-3.5 w-3.5" /> API Details</TabsTrigger>
          <TabsTrigger value="request" className="gap-1.5 text-xs"><FileJson className="h-3.5 w-3.5" /> Request Body</TabsTrigger>
          <TabsTrigger value="response" className="gap-1.5 text-xs"><FileOutput className="h-3.5 w-3.5" /> Response</TabsTrigger>
          <TabsTrigger value="credentials" className="gap-1.5 text-xs"><Key className="h-3.5 w-3.5" /> Credentials</TabsTrigger>
          <TabsTrigger value="api-test" className="gap-1.5 text-xs"><Send className="h-3.5 w-3.5" /> API Test</TabsTrigger>
        </TabsList>

        {/* ---- TAB 1: API Details ---- */}
        <TabsContent value="api-details" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">SAP OData Endpoints</CardTitle>
              <CardDescription>Available SAP Plant Maintenance API endpoints</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Method</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden md:table-cell">Endpoint URL</TableHead>
                    <TableHead className="hidden lg:table-cell">Description</TableHead>
                    <TableHead className="w-20">Module</TableHead>
                    <TableHead className="w-20" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {SAP_ENDPOINTS.map(ep => (
                    <TableRow key={ep.id} className={selectedEndpoint?.id === ep.id ? 'bg-muted/50' : ''}>
                      <TableCell><Badge className={`font-mono text-[10px] ${METHOD_COLORS[ep.method]}`}>{ep.method}</Badge></TableCell>
                      <TableCell className="text-xs font-medium">{ep.name}</TableCell>
                      <TableCell className="hidden md:table-cell font-mono text-[10px] text-muted-foreground break-all">{ep.url}</TableCell>
                      <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">{ep.description}</TableCell>
                      <TableCell><Badge variant="outline" className="text-[10px]">{ep.module}</Badge></TableCell>
                      <TableCell>
                        <Button size="sm" variant="ghost" className="text-xs h-7" onClick={() => selectEndpoint(ep)}>Select</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {selectedEndpoint && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Selected Endpoint</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <Select value={method} onValueChange={setMethod}>
                    <SelectTrigger className="w-28 h-9 text-xs font-mono"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(m => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input value={url} onChange={e => setUrl(e.target.value)} className="flex-1 h-9 text-xs font-mono" placeholder="/sap/opu/odata/sap/..." />
                  <Button size="sm" className="h-9 text-xs gap-1" onClick={() => copyToClipboard(url)}><Copy className="h-3.5 w-3.5" /> Copy</Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Name</Label>
                    <p className="text-sm font-medium">{selectedEndpoint.name}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Module</Label>
                    <p className="text-sm">{selectedEndpoint.module}</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Description</Label>
                    <p className="text-sm text-muted-foreground">{selectedEndpoint.description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ---- TAB 2: Request Body ---- */}
        <TabsContent value="request" className="space-y-4 mt-4">
          {/* Headers */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Request Headers</CardTitle>
                <Button size="sm" variant="outline" className="text-xs h-7 gap-1" onClick={addHeader}><Plus className="h-3 w-3" /> Add Header</Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">On</TableHead>
                    <TableHead>Key</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {headers.map((h, i) => (
                    <TableRow key={i}>
                      <TableCell><Switch checked={h.enabled} onCheckedChange={v => updateHeader(i, 'enabled', v)} /></TableCell>
                      <TableCell><Input value={h.key} onChange={e => updateHeader(i, 'key', e.target.value)} className="h-8 text-xs font-mono" /></TableCell>
                      <TableCell><Input value={h.value} onChange={e => updateHeader(i, 'value', e.target.value)} className="h-8 text-xs font-mono" /></TableCell>
                      <TableCell><Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => removeHeader(i)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Body */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Request Body (JSON)</CardTitle>
                <Button size="sm" variant="outline" className="text-xs h-7 gap-1" onClick={() => copyToClipboard(requestBody)}><Copy className="h-3 w-3" /> Copy</Button>
              </div>
            </CardHeader>
            <CardContent>
              <Textarea
                value={requestBody}
                onChange={e => setRequestBody(e.target.value)}
                className="font-mono text-xs min-h-[280px] bg-muted/30"
                placeholder='{ "key": "value" }'
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ---- TAB 3: Response ---- */}
        <TabsContent value="response" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-base">Response</CardTitle>
                  {responseStatus !== null && (
                    <Badge className={responseStatus >= 200 && responseStatus < 300 ? 'bg-emerald-500/15 text-emerald-700' : 'bg-red-500/15 text-red-700'}>
                      {responseStatus === 0 ? 'Error' : responseStatus}
                    </Badge>
                  )}
                  {responseTime !== null && <span className="text-xs text-muted-foreground">{responseTime} ms</span>}
                </div>
                <Button size="sm" variant="outline" className="text-xs h-7 gap-1" onClick={() => copyToClipboard(responseBody)}><Copy className="h-3 w-3" /> Copy</Button>
              </div>
            </CardHeader>
            <CardContent>
              <Textarea
                value={responseBody}
                readOnly
                className="font-mono text-xs min-h-[400px] bg-muted/30"
                placeholder="Response will appear here after running a test..."
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ---- TAB 4: Credentials ---- */}
        <TabsContent value="credentials" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">SAP Connection Settings</CardTitle>
              <CardDescription>Configure authentication for the SAP OData gateway</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">SAP Host / IP</Label>
                  <Input value={sapHost} onChange={e => setSapHost(e.target.value)} placeholder="sap-server.example.com" className="h-9 text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Port</Label>
                  <Input value={sapPort} onChange={e => setSapPort(e.target.value)} placeholder="443" className="h-9 text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">SAP Client</Label>
                  <Input value={sapClient} onChange={e => setSapClient(e.target.value)} placeholder="100" className="h-9 text-xs" />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Authentication Type</Label>
                  <Select value={authType} onValueChange={setAuthType}>
                    <SelectTrigger className="w-48 h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="basic">Basic Authentication</SelectItem>
                      <SelectItem value="oauth">OAuth 2.0</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {authType === 'basic' && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Username</Label>
                      <Input value={sapUser} onChange={e => setSapUser(e.target.value)} placeholder="SAP_USER" className="h-9 text-xs" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Password</Label>
                      <div className="relative">
                        <Input
                          type={showPass ? 'text' : 'password'}
                          value={sapPass}
                          onChange={e => setSapPass(e.target.value)}
                          placeholder="••••••••"
                          className="h-9 text-xs pr-9"
                        />
                        <Button
                          type="button" size="icon" variant="ghost"
                          className="absolute right-0 top-0 h-9 w-9"
                          onClick={() => setShowPass(p => !p)}
                        >
                          {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {authType === 'oauth' && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Client ID</Label>
                      <Input placeholder="OAuth Client ID" className="h-9 text-xs" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Client Secret</Label>
                      <Input type="password" placeholder="••••••••" className="h-9 text-xs" />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs">Token URL</Label>
                      <Input placeholder="https://sap-server/sap/bc/sec/oauth2/token" className="h-9 text-xs" />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <Button size="sm" className="text-xs">Save Credentials</Button>
                <Button size="sm" variant="outline" className="text-xs" onClick={() => { toast.info('Testing connection…'); }}>Test Connection</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ---- TAB 5: API Test ---- */}
        <TabsContent value="api-test" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">API Test Console</CardTitle>
              <CardDescription>Execute SAP OData API calls and inspect results</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* URL bar */}
              <div className="flex items-center gap-2">
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger className="w-28 h-10 text-xs font-mono font-semibold"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(m => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  value={sapHost ? `https://${sapHost}:${sapPort}${url}` : url}
                  onChange={e => setUrl(e.target.value)}
                  className="flex-1 h-10 text-xs font-mono"
                  placeholder="Full SAP OData URL"
                />
                <Button className="h-10 gap-2 px-6" onClick={runTest} disabled={isTesting}>
                  {isTesting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {isTesting ? 'Sending…' : 'Send'}
                </Button>
              </div>

              {/* Quick select */}
              <div>
                <Label className="text-xs text-muted-foreground mb-2 block">Quick Select Endpoint</Label>
                <div className="flex flex-wrap gap-2">
                  {SAP_ENDPOINTS.map(ep => (
                    <Button
                      key={ep.id}
                      size="sm"
                      variant={selectedEndpoint?.id === ep.id ? 'default' : 'outline'}
                      className="text-xs h-7 gap-1"
                      onClick={() => selectEndpoint(ep)}
                    >
                      <Badge className={`font-mono text-[9px] px-1 py-0 ${METHOD_COLORS[ep.method]}`}>{ep.method}</Badge>
                      {ep.name}
                    </Button>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Request / Response side-by-side */}
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold">Request Body</Label>
                  <Textarea
                    value={requestBody}
                    onChange={e => setRequestBody(e.target.value)}
                    className="font-mono text-xs min-h-[260px] bg-muted/30"
                    placeholder={method === 'GET' ? 'GET requests typically have no body' : '{ "key": "value" }'}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">Response</Label>
                    <div className="flex items-center gap-2">
                      {responseStatus !== null && (
                        <Badge className={responseStatus >= 200 && responseStatus < 300 ? 'bg-emerald-500/15 text-emerald-700' : 'bg-red-500/15 text-red-700'}>
                          {responseStatus === 0 ? 'Error' : responseStatus}
                        </Badge>
                      )}
                      {responseTime !== null && <span className="text-[10px] text-muted-foreground">{responseTime} ms</span>}
                    </div>
                  </div>
                  <Textarea
                    value={responseBody}
                    readOnly
                    className="font-mono text-xs min-h-[260px] bg-muted/30"
                    placeholder="Response will appear here…"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
