import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const PAGE_SIZES = [10, 20, 50, 100];

/** Client-side paging of already loaded rows; resets to page 1 when `resetKey` changes. */
export function usePagination<T>(rows: T[], resetKey: unknown, initialSize = 20) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialSize);
  useEffect(() => { setPage(1); }, [resetKey, pageSize]);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, totalPages);
  const offset = (current - 1) * pageSize;
  return { page: current, setPage, pageSize, setPageSize, totalPages, offset, pageRows: rows.slice(offset, offset + pageSize), total: rows.length };
}

interface Props { page: number; totalPages: number; pageSize: number; total: number; offset: number; setPage: (p: number) => void; setPageSize: (s: number) => void; }

export function TablePagination({ page, totalPages, pageSize, total, offset, setPage, setPageSize }: Props) {
  if (total === 0) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
    .reduce<(number | 'e')[]>((acc, p, i, arr) => { if (i > 0 && p - arr[i - 1] > 1) acc.push('e'); acc.push(p); return acc; }, []);
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-border px-4 py-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>Showing {offset + 1}–{Math.min(offset + pageSize, total)} of {total}</span>
        <Select value={String(pageSize)} onValueChange={v => setPageSize(Number(v))}>
          <SelectTrigger className="h-7 w-[90px] text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>{PAGE_SIZES.map(s => <SelectItem key={s} value={String(s)}>{s} / page</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1">
        <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page === 1} onClick={() => setPage(1)}>First</Button>
        <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</Button>
        <span className="px-2 text-xs text-muted-foreground sm:hidden">{page}/{totalPages}</span>
        {pages.map((p, i) => p === 'e'
          ? <span key={`e${i}`} className="hidden px-1 text-xs text-muted-foreground sm:inline">…</span>
          : <Button key={p} variant={p === page ? 'default' : 'outline'} size="sm" className="hidden h-7 w-7 p-0 text-xs sm:inline-flex" onClick={() => setPage(p)}>{p}</Button>)}
        <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</Button>
        <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page === totalPages} onClick={() => setPage(totalPages)}>Last</Button>
      </div>
    </div>
  );
}
