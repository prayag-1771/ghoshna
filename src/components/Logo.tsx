import { cn } from "@/lib/cn";

/** The horn loudspeaker that hangs at every pandal, station and fair. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8", className)}>
      <rect width="32" height="32" rx="8" fill="#e0a33a" />
      <path d="M6.4 13.4h3.4c3.9 0 7-1.6 9.4-5.2v15.6c-2.4-3.6-5.5-5.2-9.4-5.2H6.4a1.6 1.6 0 0 1-1.6-1.6v-2a1.6 1.6 0 0 1 1.6-1.6Z" fill="#171611" />
      <path d="M9.6 20.2h3.1l1 4.2h-3Z" fill="#171611" />
      <path d="M22.4 12.6a5 5 0 0 1 0 6.8M25.2 9.8a9 9 0 0 1 0 12.4" fill="none" stroke="#171611" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}
