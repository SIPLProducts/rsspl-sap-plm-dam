import { RingSpinner } from '@/components/shared/RingSpinner';
import { useMemo, useState } from 'react';
import { Eye, RefreshCw, Search } from 'lucide-react';
import { rgpApprovalState, type RgpRecord } from '@/lib/sapRgpChange';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const toDDMMYYYY = (iso: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; };
const statusOf = (s: string, pendingLabel = 'Pending') => {
  const a = rgpApprovalState(s);
  return a === 'approved' ? 'Approved' : a === 'rejected' ? 'Rejected' : a === 'pending' ? pendingLabel : s || '—';
};

interface Props { pendingLabel?: string; records: RgpRecord[] | null; loading: boolean; error: string; onRefresh: () => void; onSelect: (r: RgpRecord) => void }

export function RlRecordList({ pendingLabel = 'Pending', records, loading, error, onRefresh, onSelect }: Props) {
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!records) return [];
    if (!t) return records;
    return records.filter(r => [r.rlNo, r.department, r.purpose, r.plant, r.plantName, statusOf(r.status, pendingLabel)].some(x => x.toLowerCase().includes(t)));
  }, [records, q]);

  return (
    <Card className="glass-card">
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="text-base">Requisition Letters{records ? ` (${shown.length})` : ''}</CardTitle>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="h-9 w-56 pl-8" placeholder="Filter list…" value={q} onChange={e => setQ(e.target.value)} aria-label="Filter requisition letters" />
          </div>
          <Button size="sm" onClick={onRefresh} disabled={loading}>{loading ? <RingSpinner className="mr-2 h-4 w-4 " /> : <RefreshCw className="mr-2 h-4 w-4" />}Refresh</Button>
        </div>
      </CardHeader>
      <CardContent>
        {error && <p className="pb-3 text-sm text-destructive">{error}</p>}
        {loading && !records ? <p className="py-6 text-center text-sm text-muted-foreground">Loading requisition letters from SAP…</p>
          : records && shown.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No requisition letters found.</p>
          : records && (
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full min-w-[760px] text-sm">
                <thead><tr className="border-b text-left text-xs uppercase text-muted-foreground">
                  <th className="p-2">RL No.</th><th className="p-2">Date</th><th className="p-2">Plant</th><th className="p-2">Department</th><th className="p-2">Purpose</th><th className="p-2">Status</th><th className="p-2 text-right">Action</th>
                </tr></thead>
                <tbody>{shown.map(r => {
                  const a = rgpApprovalState(r.status);
                  return (
                    <tr key={r.rlNo} className="cursor-pointer border-b last:border-0 hover:bg-muted/40" onClick={() => onSelect(r)}>
                      <td className="p-2 font-medium">{r.rlNo}</td>
                      <td className="p-2">{toDDMMYYYY(r.passDate) || '—'}</td>
                      <td className="p-2">{[r.plant, r.plantName].filter(Boolean).join(' - ') || '—'}</td>
                      <td className="p-2">{r.department || '—'}</td>
                      <td className="p-2">{r.purpose || '—'}</td>
                      <td className="p-2"><Badge variant={a === 'rejected' ? 'destructive' : a === 'approved' ? 'default' : 'secondary'}>{statusOf(r.status, pendingLabel)}</Badge></td>
                      <td className="p-2 text-right"><Button size="sm" variant="outline" onClick={e => { e.stopPropagation(); onSelect(r); }}><Eye className="mr-1 h-4 w-4" />View</Button></td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          )}
      </CardContent>
    </Card>
  );
}
