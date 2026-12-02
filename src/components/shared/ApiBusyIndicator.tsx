import { createPortal } from 'react-dom';
import { RingSpinner } from './RingSpinner';

/** Centered overlay while a SAP request runs; blocks clicks so actions can't be submitted twice. Render-only. */
export function ApiBusyIndicator({ active, label = 'Loading...' }: { active: boolean; label?: string }) {
  if (!active) return null;
  return createPortal(
    <div role="status" aria-live="polite" aria-busy="true"
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-background/40 backdrop-blur-[2px] animate-in fade-in duration-150">
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card/95 px-8 py-6 shadow-2xl">
        <RingSpinner className="h-10 w-10" />
        <span className="text-sm font-medium text-foreground">{label}</span>
      </div>
    </div>, document.body
  );
}
