import { Loader2 } from 'lucide-react';

/** Floating, non-blocking spinner shown while a SAP request is in progress. Render-only. */
export function ApiBusyIndicator({ active, label = 'Loading from SAP…' }: { active: boolean; label?: string }) {
  if (!active) return null;
  return (
    <div role="status" aria-live="polite" aria-busy="true"
      className="pointer-events-none fixed right-4 top-16 z-50 flex items-center gap-2 rounded-full border border-border bg-background/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-lg backdrop-blur">
      <Loader2 className="h-4 w-4 animate-spin text-primary" />
      <span>{label}</span>
    </div>
  );
}
