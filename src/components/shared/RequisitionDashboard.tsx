import { RingSpinner } from '@/components/shared/RingSpinner';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, FileBarChart, FilePlus2, Pencil, RefreshCw, Search, UserCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useRole } from '@/lib/roles';
import { requisitionActions, requisitionBase } from '@/lib/requisitionLetterScreens';
import { fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems } from '@/lib/sapConfig';
import { fetchRgpRecords, findRlDisplayConfig, rgpApprovalState, type GatePassType, type RgpRecord } from '@/lib/sapRgpChange';

const icons = { create: FilePlus2, change: Pencil, display: Eye, report: FileBarChart, 'hod-actions': UserCheck };
const states = [
  { key: 'pending', label: 'Pending HOD Approval', color: 'bg-warning', text: 'text-warning' },
  { key: 'approved', label: 'Approved', color: 'bg-primary', text: 'text-primary' },
  { key: 'rejected', label: 'Rejected', color: 'bg-destructive', text: 'text-destructive' },
  { key: 'unknown', label: 'Other', color: 'bg-muted-foreground', text: 'text-muted-foreground' },
] as const;

export function RequisitionDashboard({ type }: { type: GatePassType }) {
  const navigate = useNavigate();
  const { hasAccess } = useRole();
  const base = requisitionBase(type);
  const actions = requisitionActions.filter(a => hasAccess(`${base}/${a.key}`));
  const canRead = actions.some(a => a.key !== 'create');
  const [records, setRecords] = useState<RgpRecord[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(0);
  const sequence = useRef(0);
  const refresh = useCallback(async () => {
    if (!canRead) return;
    const current = ++sequence.current;
    setLoading(true); setError('');
    try {
      await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
      const config = findRlDisplayConfig();
      if (!config) throw new Error('No active RL Display API configured.');
      const result = await fetchRgpRecords(config, type);
      if (current === sequence.current) { setRecords(result); setPage(0); }
    } catch (e) {
      if (current === sequence.current) setError(e instanceof Error ? e.message : 'Unable to load requisition letters.');
    } finally { if (current === sequence.current) setLoading(false); }
  }, [canRead, type]);
  useEffect(() => {
    setRecords(null);
    void refresh();
    return () => { sequence.current += 1; };
  }, [refresh]);

  const counts = useMemo(() => states.map(s => ({ ...s, count: records?.filter(r => rgpApprovalState(r.status) === s.key).length ?? 0 })), [records]);
  const filtered = useMemo(() => (records ?? []).filter(r => {
    const match = [r.rlNo, r.plant, r.department, r.reqName, r.purpose, r.status].some(v => v.toLowerCase().includes(query.trim().toLowerCase()));
    return match && (status === 'all' || rgpApprovalState(r.status) === status);
  }), [records, query, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / 20));
  const currentPage = Math.min(page, pages - 1);
  const displayed = filtered.slice(currentPage * 20, currentPage * 20 + 20);

  return <div className="space-y-6">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
        <h1 className="text-xl font-bold break-words sm:text-2xl">REQUISITION LETTER {type === 'RGP' ? 'RETURNABLE' : 'NON-RETURNABLE'} GATE PASS</h1>
        <p className="mt-1 text-sm text-muted-foreground">Dashboard</p>
      </div>
      <Badge variant="secondary" className="font-mono">T-Code: {type === 'RGP' ? 'ZPM_RGPRL' : 'ZPM_NRGPRL'}</Badge>
    </header>

    <section aria-label="Quick actions" className="flex flex-wrap items-center gap-2 border-y py-3">
      <h2 className="mr-3 text-sm font-semibold">Quick Actions</h2>
      {actions.map(a => { const Icon = icons[a.key]; return <Button key={a.key} variant={a.key === 'create' ? 'default' : 'outline'} size="sm" onClick={() => navigate(`${base}/${a.key}`)}><Icon className="mr-2 h-4 w-4" />{a.label}</Button>; })}
    </section>

    {canRead && <>
      <section aria-label="Requisition summary" className="grid grid-cols-2 gap-6 border-b pb-6 lg:grid-cols-4">
        {[{ label: 'Total Requisition Letters', count: records?.length ?? 0, text: 'text-foreground' }, ...counts.slice(0, 3)].map(s => <div key={s.label} className="space-y-2">
          <p className="text-sm text-muted-foreground">{s.label}</p>
          <p className={`text-3xl font-bold ${s.text}`}>{records ? s.count : '—'}</p>
        </div>)}
      </section>

      <section aria-label="Approval overview" className="space-y-4 border-b pb-6">
        <h2 className="text-base font-semibold">Approval Overview</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {counts.filter(s => s.key !== 'unknown' || s.count > 0).map(s => <div key={s.key} className="space-y-2">
            <div className="flex justify-between gap-2 text-xs"><span>{s.label}</span><span className="font-semibold">{records ? s.count : '—'}</span></div>
            <div className="flex h-2 overflow-hidden rounded-full bg-muted" role="meter" aria-label={s.label} aria-valuenow={s.count} aria-valuemin={0} aria-valuemax={Math.max(1, records?.length ?? 0)}>
              {Array.from({ length: 20 }, (_, i) => <span key={i} className={`flex-1 ${records?.length && i < Math.round(s.count / records.length * 20) ? s.color : ''}`} />)}
            </div>
          </div>)}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Requisition Letters{records ? ` (${filtered.length})` : ''}</h2>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <div className="relative min-w-0 basis-full sm:w-56 sm:flex-1 sm:basis-auto"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input aria-label="Search requisition letters" placeholder="Search requisition letters…" className="pl-9" value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} /></div>
            <Select value={status} onValueChange={v => { setStatus(v); setPage(0); }}><SelectTrigger className="w-40" aria-label="Status filter"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem>{states.map(s => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}</SelectContent></Select>
            <Button variant="outline" disabled={loading} onClick={() => void refresh()}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Refresh</Button>
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="overflow-x-auto rounded-md border">
          <Table className="min-w-[820px]">
            <TableHeader><TableRow>{['RL No.', 'Date', 'Plant', 'Department', 'Requester', 'Purpose', 'Status', 'Actions'].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {displayed.map(r => { const state = rgpApprovalState(r.status); return <TableRow key={r.rlNo}>
                <TableCell className="font-mono font-medium">{r.rlNo}</TableCell><TableCell className="whitespace-nowrap">{r.passDate}</TableCell><TableCell>{r.plant}</TableCell><TableCell>{r.department}</TableCell><TableCell>{r.reqName}</TableCell><TableCell className="max-w-64 break-words">{r.purpose}</TableCell>
                <TableCell>{r.status && <Badge variant={state === 'approved' ? 'default' : state === 'rejected' ? 'destructive' : 'secondary'}>{state === 'unknown' ? r.status : states.find(s => s.key === state)?.label}</Badge>}</TableCell>
                <TableCell><div className="flex gap-1">{(['display', 'change'] as const).filter(a => hasAccess(`${base}/${a}`)).map(a => { const Icon = icons[a]; return <Button key={a} size="icon" variant="ghost" title={`${a === 'display' ? 'Display' : 'Change'} ${r.rlNo}`} aria-label={`${a === 'display' ? 'Display' : 'Change'} ${r.rlNo}`} onClick={() => navigate(`${base}/${a}?rl=${encodeURIComponent(r.rlNo)}`)}><Icon className="h-4 w-4" /></Button>; })}</div></TableCell>
              </TableRow>; })}
              {!displayed.length && <TableRow><TableCell colSpan={8} className="h-28 text-center">{loading ? <span className="inline-flex items-center gap-2"><RingSpinner className="h-4 w-4 " />Loading requisition letters…</span> : records ? 'No requisition letters found.' : 'No requisition data loaded.'}</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
        {pages > 1 && <div className="flex items-center justify-end gap-3 text-sm"><Button variant="outline" size="sm" disabled={!currentPage} onClick={() => setPage(currentPage - 1)}>Previous</Button><span>{currentPage + 1} / {pages}</span><Button variant="outline" size="sm" disabled={currentPage === pages - 1} onClick={() => setPage(currentPage + 1)}>Next</Button></div>}
      </section>
    </>}
  </div>;
}