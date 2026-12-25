export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#lg)" />
      <rect x="9" y="7" width="14" height="18" rx="2" fill="white" />
      <rect x="11.5" y="10" width="6" height="1.8" rx=".9" fill="#6366f1" />
      <rect x="11.5" y="14" width="9" height="1.2" rx=".6" fill="#c7d2fe" />
      <rect x="11.5" y="16.6" width="7.5" height="1.2" rx=".6" fill="#c7d2fe" />
      <rect x="11.5" y="19.2" width="8.5" height="1.2" rx=".6" fill="#c7d2fe" />
    </svg>
  );
}
