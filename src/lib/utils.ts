import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Dates are stored as UTC midnight (@db.Date); format in UTC so they never shift a day. */
export function fmtDate(d: Date | string | null | undefined, style: "short" | "long" | "month" = "short") {
  if (!d) return "";
  const x = typeof d === "string" ? new Date(d) : d;
  const day = x.getUTCDate();
  const m = MONTHS[x.getUTCMonth()];
  const y = x.getUTCFullYear();
  if (style === "month") return `${m} ${y}`;
  if (style === "long") return `${day} ${m} ${y}`;
  return `${day} ${m}`;
}

export function isoDate(d: Date | null | undefined) {
  return d ? d.toISOString().slice(0, 10) : "";
}

export function daysBetween(a: Date, b: Date) {
  return Math.round((b.getTime() - a.getTime()) / 864e5);
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
}

export function yearLabel(yearNumber: number) {
  return `${2026 + yearNumber}–${String(27 + yearNumber).padStart(2, "0")}`;
}
