import { RingSpinner } from '@/components/shared/RingSpinner';
import { formatSapDocumentDate } from '@/lib/gatePassSapDetails';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Eye, Factory, FileBarChart, FilePlus2, PackageCheck, Pencil, RefreshCw, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useRole } from '@/lib/roles';
import { gatePassActions, gatePassBase } from '@/lib/gatePassScreens';
import { findGatePassConfig, gatePassTCode, gatePassTitle, NOT_CONFIGURED, slugFromKind, type GatePassKind } from '@/lib/gatePass';
import { fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems } from '@/lib/sapConfig';
import { emptyReportFilters, fetchGatePassReport, type GatePassReportRow } from '@/lib/sapGatePassReport';

const icons = { create: FilePlus2, change: Pencil, display: Eye, report: FileBarChart, 'store-incharge': PackageCheck, 'plant-scm-head': Building2, 'plant-head': Factory };
const stateOf = (s: string) => { const u = s.toUpperCase(); return u.includes('REJECT') ? 'rejected' : u.includes('APPROV') && !u.includes('PENDING') ? 'approved' : u ? 'pending' : 'unknown'; };

/** Read-only dashboard for a gate pass type; data comes from that type's Report API only. */
export function GatePassDashboard({ kind }: { kind: GatePassKind }) {
  const navigate = useNavigate();
  const { hasAccess } = useRole();
  const base = gatePassBase(slugFromKind(kind));
  const actions = gatePassActions.filter(a => hasAccess(`${base}/${a.key}`));
  const canRead = actions.some(a => a.key !== 'create');
  const [rows, setRows] = useState<GatePassReportRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const seq = useRef(0);

  const refresh = useCallback(async () => {
    if (!canRead) return;
    const cur = ++seq.current;
    setLoading(true); setError('');
    try {
      await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
      const cfg = findGatePassConfig(kind, 'Report');
      if (!cfg) throw new Error(NOT_CONFIGURED);
      const res = await fetchGatePassReport(cfg, kind, emptyReportFilters());
      if (cur !== seq.current) return;
      if (res.ok) setRows(res.rows); else setError(res.message);
    } catch (e) { if (cur === seq.current) setError(e instanceof Error ? e.message : 'Unable to load gate passes.'); }
    finally { if (cur === seq.current) setLoading(false); }
  }, [canRead, kind]);
  useEffect(() => { setRows(null); void refresh(); return () => { seq.current += 1; }; }, [refresh]);

  const passes = useMemo(() => { const m = new Map<string, GatePassReportRow>(); (rows ?? []).forEach(r => r.gpNo && !m.has(r.gpNo) && m.set(r.gpNo, r)); return [...m.values()]; }, [rows]);
  const counts = useMemo(() => ({ total: passes.length, pending: passes.filter(p => stateOf(p.gpStatus) === 'pending').length, approved: passes.filter(p => stateOf(p.gpStatus) === 'approved').length, rejected: passes.filter(p => stateOf(p.gpStatus) === 'rejected').length }), [passes]);
  const shown = passes.filter(p => [p.gpNo, p.rlNo, p.plant, p.department, p.requester, p.purpose, p.gpStatus].some(v => v.toLowerCase().includes(query.trim().toLowerCase()))).slice(0, 50);

  return <div className="space-y-6">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
        <h1 className="text-xl font-bold break-words sm:text-2xl">{gatePassTitle(kind)}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Dashboard</p>
      </div>
      <Badge variant="secondary" className="font-mono">T-Code: {gatePassTCode(kind)}</Badge>
    </header>
    <section aria-label="Quick actions" className="flex flex-wrap items-center gap-2 border-y py-3">
      <h2 className="mr-3 text-sm font-semibold">Quick Actions</h2>
      {actions.map(a => { const Icon = icons[a.key]; return <Button key={a.key} variant={a.key === 'create' ? 'default' : 'outline'} size="sm" onClick={() => navigate(`${base}/${a.key}`)}><Icon className="mr-2 h-4 w-4" />{a.label}</Button>; })}
      {!actions.length && <p className="text-sm text-muted-foreground">No actions are assigned to your role.</p>}
    </section>
    {canRead && <>
      <section aria-label="Gate pass summary" className="grid grid-cols-2 gap-6 border-b pb-6 lg:grid-cols-4">
        {[['Total Gate Passes', counts.total, 'text-foreground'], ['Pending Approval', counts.pending, 'text-warning'], ['Approved', counts.approved, 'text-primary'], ['Rejected', counts.rejected, 'text-destructive']].map(([l, c, t]) =>
          <div key={l as string} className="space-y-2"><p className="text-sm text-muted-foreground">{l}</p><p className={`text-3xl font-bold ${t}`}>{rows ? c : '—'}</p></div>)}
      </section>
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Gate Passes{rows ? ` (${passes.length})` : ''}</h2>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <div className="relative min-w-0 basis-full sm:w-56 sm:flex-1 sm:basis-auto"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input aria-label="Search gate passes" placeholder="Search gate passes…" className="pl-9" value={query} onChange={e => setQuery(e.target.value)} /></div>
            <Button variant="outline" disabled={loading} onClick={() => void refresh()}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Refresh</Button>
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="overflow-x-auto rounded-md border">
          <Table className="min-w-[760px]">
            <TableHeader><TableRow>{['GP No.', 'RL No.', 'Date', 'Plant', 'Department', 'Requester', 'Status', 'Level'].map(h => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {shown.map(p => <TableRow key={p.gpNo}>
                <TableCell className="font-mono font-medium">{p.gpNo}</TableCell><TableCell className="font-mono">{p.rlNo}</TableCell><TableCell className="whitespace-nowrap">{formatSapDocumentDate(p.passDate)}</TableCell><TableCell>{p.plant}</TableCell><TableCell>{p.department}</TableCell><TableCell>{p.requester}</TableCell>
                <TableCell>{p.gpStatus && <Badge variant={stateOf(p.gpStatus) === 'approved' ? 'default' : stateOf(p.gpStatus) === 'rejected' ? 'destructive' : 'secondary'}>{p.gpStatus}</Badge>}</TableCell><TableCell>{p.gpLevel}</TableCell>
              </TableRow>)}
              {!shown.length && <TableRow><TableCell colSpan={8} className="h-28 text-center">{loading ? <span className="inline-flex items-center gap-2"><RingSpinner className="h-4 w-4 " />Loading gate passes…</span> : rows ? 'No gate passes found.' : 'No gate pass data loaded.'}</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </section>
    </>}
  </div>;
}
