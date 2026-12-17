export function Mark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="9" cy="16" r="4" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="23" cy="16" r="4" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="2.2" className="fill-copper" />
    </svg>
  );
}
