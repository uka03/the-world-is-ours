export function BrandMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <ellipse cx="20" cy="20" rx="7.5" ry="17" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M3.5 14h33M3.5 26h33" stroke="currentColor" strokeWidth="1" />
      <circle cx="29" cy="11" r="2.6" fill="#C7A66A" />
    </svg>
  );
}

export function Wordmark({ light }: { light?: boolean }) {
  return (
    <span className={`flex items-center gap-2.5 ${light ? "text-ivory" : "text-navy"}`}>
      <BrandMark className="size-8 shrink-0" />
      <span className="font-display text-[19px] font-semibold leading-none tracking-[0.04em]">The World Is Ours</span>
    </span>
  );
}
