import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/StatusBadges';
import { Plus, Search, Loader2, AlertTriangle, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { fetchWorkCentersFromSap, type SapWorkCenter } from '@/lib/sapWorkCenter';

const WorkCentres = () => {
  const navigate = useNavigate();
  const [arbpl, setArbpl] = useState('');
  const [werks, setWerks] = useState('');
  const [rows, setRows] = useState<SapWorkCenter[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchWorkCentersFromSap(arbpl, werks);
      setRows(result);
    } catch (e) {
      setRows(null);
      setError(e instanceof Error ? e.message : 'Failed to load work centres from SAP');
    } finally {
      setLoading(false);
    }
  };

  const resetSearch = () => {
    setArbpl('');
    setWerks('');
    setRows(null);
    setError(null);
  };

  const itemColumns = useMemo(() => {
    const keys: string[] = [];
    (rows || []).forEach(wc => wc.items.forEach(item => {
      Object.keys(item).forEach(k => { if (!keys.includes(k)) keys.push(k); });
    }));
    return keys;
  }, [rows]);

  const canSearch = !loading && (arbpl.trim() !== '' || werks.trim() !== '');

  return (
    <div className="space-y-6">
      <PageHeader title="Work Centres" description="Display maintenance work centres from SAP">
        <Button onClick={() => navigate('/work-centres/create')} className="gradient-primary border-0 text-white">
          <Plus className="h-4 w-4 mr-1" /> Create
        </Button>
      </PageHeader>

      {/* Search */}
      <Card className="glass-card">
        <CardHeader className="pb-2"><CardTitle className="text-sm">Search SAP</CardTitle></CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="space-y-1.5">
              <Label className="text-xs">Work Center (ARBPL)</Label>
              <Input value={arbpl} onChange={e => setArbpl(e.target.value)} placeholder="Enter work center" onKeyDown={e => { if (e.key === 'Enter' && canSearch) runSearch(); }} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Plant (WERKS)</Label>
              <Input value={werks} onChange={e => setWerks(e.target.value)} placeholder="Enter plant" onKeyDown={e => { if (e.key === 'Enter' && canSearch) runSearch(); }} />
            </div>
            <div className="flex gap-2">
              <Button onClick={runSearch} disabled={!canSearch} className="gradient-primary border-0 text-white">
                {loading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Search className="h-4 w-4 mr-1" />} Search
              </Button>
              <Button variant="ghost" onClick={resetSearch} className="text-xs text-muted-foreground">
                <RotateCcw className="h-3 w-3 mr-1" /> Reset
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading && (
        <Card className="glass-card"><CardContent className="p-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Fetching work centres from SAP...
        </CardContent></Card>
      )}

      {!loading && error && (
        <Card className="glass-card border-l-4 border-l-destructive">
          <CardContent className="p-4 space-y-2">
            <p className="text-sm font-medium flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-4 w-4" /> Could not load work centres
            </p>
            <p className="text-xs text-muted-foreground break-all">{error}</p>
            <Button size="sm" variant="outline" onClick={runSearch}>Retry</Button>
          </CardContent>
        </Card>
      )}

      {!loading && !error && rows === null && (
        <Card className="glass-card"><CardContent className="p-8 text-center text-sm text-muted-foreground">
          Enter a work center and/or plant, then search to display live SAP data.
        </CardContent></Card>
      )}

      {!loading && !error && rows !== null && rows.length === 0 && (
        <Card className="glass-card"><CardContent className="p-8 text-center text-sm text-muted-foreground">
          SAP returned no work centres for this search.
        </CardContent></Card>
      )}

      {!loading && !error && rows !== null && rows.length > 0 && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="glass-card border-l-4 border-l-primary">
              <CardContent className="p-3">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Work Centres</p>
                <p className="text-2xl font-bold text-primary">{rows.length}</p>
              </CardContent>
            </Card>
            <Card className="glass-card">
              <CardContent className="p-3">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Capacity Items</p>
                <p className="text-2xl font-bold">{rows.reduce((sum, wc) => sum + wc.items.length, 0)}</p>
              </CardContent>
            </Card>
          </div>

          <Card className="glass-card">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Work Centre Details</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[10px] uppercase">Work Center (ARBPL)</TableHead>
                    <TableHead className="text-[10px] uppercase">Plant (WERKS)</TableHead>
                    <TableHead className="text-[10px] uppercase">Category (VERWE)</TableHead>
                    <TableHead className="text-[10px] uppercase">Task List Usage (PLANV)</TableHead>
                    <TableHead className="text-[10px] uppercase">Std Value Key (VGWTS)</TableHead>
                    <TableHead className="text-[10px] uppercase">Control Key (STEUS)</TableHead>
                    <TableHead className="text-[10px] uppercase hidden lg:table-cell">Person Resp. (VERAN)</TableHead>
                    <TableHead className="text-[10px] uppercase hidden lg:table-cell">Short Text (KTEXT)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((wc, i) => (
                    <TableRow key={`${wc.ARBPL}-${wc.WERKS}-${i}`} className="hover:bg-muted/50">
                      <TableCell className="font-mono text-xs font-medium text-primary">{wc.ARBPL || '—'}</TableCell>
                      <TableCell className="text-xs">{wc.WERKS || '—'}</TableCell>
                      <TableCell><Badge variant="outline" className="text-[11px]">{wc.VERWE || '—'}</Badge></TableCell>
                      <TableCell className="text-xs">{wc.PLANV || '—'}</TableCell>
                      <TableCell className="text-xs">{wc.VGWTS || '—'}</TableCell>
                      <TableCell className="text-xs">{wc.STEUS || '—'}</TableCell>
                      <TableCell className="hidden lg:table-cell text-xs">{wc.VERAN || '—'}</TableCell>
                      <TableCell className="hidden lg:table-cell text-xs">{wc.KTEXT || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {rows.some(wc => Object.keys(wc.extra).length > 0) && (
            <Card className="glass-card">
              <CardHeader className="pb-2"><CardTitle className="text-sm">Additional SAP Fields</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {rows.filter(wc => Object.keys(wc.extra).length > 0).map((wc, i) => (
                  <div key={`extra-${i}`} className="space-y-2">
                    <p className="text-xs font-medium text-primary font-mono">{wc.ARBPL} / {wc.WERKS}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {Object.entries(wc.extra).map(([key, value]) => (
                        <div key={key} className="rounded-md border border-border p-2">
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{key}</p>
                          <p className="text-xs break-all">{value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {itemColumns.length > 0 && (
            <Card className="glass-card">
              <CardHeader className="pb-2"><CardTitle className="text-sm">Capacity Items</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-[10px] uppercase">Work Center</TableHead>
                      {itemColumns.map(col => (
                        <TableHead key={col} className="text-[10px] uppercase">{col}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.flatMap((wc, wi) => wc.items.map((item, ii) => (
                      <TableRow key={`${wi}-${ii}`} className="hover:bg-muted/50">
                        <TableCell className="font-mono text-xs text-primary">{wc.ARBPL}</TableCell>
                        {itemColumns.map(col => (
                          <TableCell key={col} className="text-xs">{item[col] || '—'}</TableCell>
                        ))}
                      </TableRow>
                    )))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
};

export default WorkCentres;
