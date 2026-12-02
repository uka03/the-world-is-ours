"use client";
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg px-6 py-24 text-center">
      <p className="eyebrow">Turbulence</p>
      <h1 className="mt-2 text-[44px]">Something went wrong</h1>
      <p className="mt-3 text-muted">{error.digest ? `Reference ${error.digest}. ` : ""}Your data is safe. Try again, and if it keeps happening, reload the page.</p>
      <button onClick={reset} className="btn-gold mt-8">Try again</button>
    </div>
  );
}
