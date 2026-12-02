"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Destination photo. If the image is missing or fails, shows an illustrated postcard instead of a broken image. */
export function Photo({ src, alt, className, label, seed, priority }: { src?: string | null; alt: string; className?: string; label?: string; seed?: string; priority?: boolean }) {
  const [failed, setFailed] = useState(!src);
  const ref = useRef<HTMLImageElement>(null);
  // An image that failed before hydration never fires onError in React; check on mount.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);
  if (failed) return <Postcard className={className} label={label ?? alt} seed={seed ?? alt} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={ref} src={src!} alt={alt} className={cn("h-full w-full object-cover", className)} loading={priority ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} />
  );
}

const SKIES = [
  ["#19344A", "#C7A66A"],
  ["#101C2C", "#78917D"],
  ["#19344A", "#E6DED0"],
  ["#2A4A5E", "#C7A66A"],
  ["#101C2C", "#B98F5A"],
];

export function Postcard({ label, seed, className }: { label: string; seed: string; className?: string }) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [top, glow] = SKIES[h % SKIES.length];
  const peak = 30 + (h % 25);
  const id = `pc${h}`;
  return (
    <div className={cn("relative h-full w-full overflow-hidden", className)} role="img" aria-label={label}>
      <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={top} />
            <stop offset="1" stopColor={glow} />
          </linearGradient>
        </defs>
        <rect width="400" height="260" fill={`url(#${id}s)`} />
        <circle cx={120 + (h % 160)} cy={150} r="34" fill="#F7F5EF" opacity="0.55" />
        <path d={`M0 200 L${80 + (h % 40)} ${200 - peak * 2} L${170} ${180} L${250 + (h % 30)} ${120 - peak / 2} L400 190 L400 260 L0 260Z`} fill="#101C2C" opacity="0.55" />
        <path d={`M0 225 Q100 ${195 - (h % 20)} 200 220 T400 215 L400 260 L0 260Z`} fill="#101C2C" opacity="0.85" />
      </svg>
      <span className="absolute bottom-3 left-4 right-4 font-display text-xl leading-tight text-ivory/90">{label}</span>
    </div>
  );
}
