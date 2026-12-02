import { Loader2 } from 'lucide-react';
import { createPortal } from 'react-dom';

/** Floating, non-blocking spinner shown while a SAP request is in progress. Render-only. */
export function ApiBusyIndicator({ active, label = 'Loading from SAP…' }: { active: boolean; label?: string }) {
  if (!active) return null;
  return createPortal(
    <div role="status" aria-live="polite" aria-busy="true"
      className="pointer-events-none fixed right-4 top-16 z-[1100] flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-border bg-background/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-lg backdrop-blur">
      <Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none text-primary" />
      <span>{label}</span>
    </div>, document.body
  );
}
