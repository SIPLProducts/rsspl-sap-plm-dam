import { cn } from '@/lib/utils';

/** Shared blue ring spinner. Size via className (e.g. h-4 w-4); defaults to h-4 w-4. */
export function RingSpinner({ className, label }: { className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      className={cn('h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none text-spinner', className)}>
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21.5 12a9.5 9.5 0 0 0-9.5-9.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
