export default function Loading() {
  return (
    <div className="px-5 pt-12 sm:px-8 lg:px-12" aria-busy="true" aria-live="polite">
      <div className="h-4 w-32 animate-pulse rounded bg-sand" />
      <div className="mt-4 h-12 w-80 max-w-full animate-pulse rounded bg-sand" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[4/3] animate-pulse rounded-[6px] bg-sand/70" />)}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
