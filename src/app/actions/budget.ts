"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/server/db";
import { requireWorkspace } from "@/lib/server/auth";
import { BUDGET_CATEGORIES, toMinor, toUsdCents } from "@/lib/domain/money";
import { fail, ok, type ActionResult } from "@/lib/action-result";

function refresh() {
  revalidatePath("/budget");
  revalidatePath("/overview");
}

async function rates(workspaceId: string) {
  const r = await db.exchangeRate.findMany({ where: { workspaceId } });
  return Object.fromEntries(r.map((x) => [x.currency, Number(x.perUsd)]));
}

const ExpenseForm = z.object({
  id: z.string().optional(),
  date: z.string().date(),
  description: z.string().trim().min(1, "Describe the expense").max(200),
  category: z.enum(BUDGET_CATEGORIES),
  amount: z.coerce.number().positive("Amount must be more than zero").max(10_000_000_000),
  currency: z.string().regex(/^[A-Z]{3}$/),
  iso3: z.union([z.literal(""), z.string().regex(/^[A-Z]{3}$/)]).optional(),
  paidById: z.string().optional(),
  split: z.enum(["SHARED", "PERSONAL"]).default("SHARED"),
});

export async function saveExpense(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = ExpenseForm.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail(p.error.issues[0].message);
  const d = p.data;
  const r = await rates(workspaceId);
  if (d.currency !== "USD" && !r[d.currency]) return fail(`Add an exchange rate for ${d.currency} first (Currencies panel).`);
  const amountMinor = toMinor(d.amount, d.currency);
  const country = d.iso3 ? await db.country.findUnique({ where: { iso3: d.iso3 }, select: { id: true } }) : null;
  const payer = d.paidById ? await db.user.findFirst({ where: { id: d.paidById, workspaceId }, select: { id: true } }) : null;
  const data = {
    date: new Date(`${d.date}T00:00:00Z`), description: d.description, category: d.category, amountMinor, currency: d.currency,
    amountUsdCents: toUsdCents(amountMinor, d.currency, r), countryId: country?.id ?? null, paidById: payer?.id ?? null, split: d.split,
  };
  if (d.id) {
    const res = await db.expense.updateMany({ where: { id: d.id, workspaceId }, data });
    if (!res.count) return fail("Expense not found.");
  } else {
    await db.expense.create({ data: { ...data, workspaceId } });
  }
  refresh();
  return ok();
}

export async function deleteExpense(id: string) {
  const { workspaceId } = await requireWorkspace();
  await db.expense.deleteMany({ where: { id, workspaceId } });
  refresh();
}

const BudgetForm = z.object({
  totalMin: z.coerce.number().int().min(0),
  totalMax: z.coerce.number().int().min(0),
  target: z.coerce.number().int().min(0),
});

export async function saveBudget(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = BudgetForm.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Enter whole dollar amounts.");
  if (p.data.totalMax < p.data.totalMin) return fail("The maximum must be at least the minimum.");
  const allocations = BUDGET_CATEGORIES.map((c) => ({ category: c, plannedCents: BigInt(Math.max(0, Math.round(Number(fd.get(`alloc_${c}`) || 0)))) * BigInt(100) }));
  await db.budget.update({
    where: { workspaceId },
    data: {
      totalMinCents: BigInt(p.data.totalMin) * BigInt(100),
      totalMaxCents: BigInt(p.data.totalMax) * BigInt(100),
      targetCents: BigInt(p.data.target) * BigInt(100),
      allocations: { deleteMany: {}, create: allocations },
    },
  });
  refresh();
  return ok();
}

export async function saveRate(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { workspaceId } = await requireWorkspace();
  const p = z.object({ currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Use a 3-letter code"), perUsd: z.coerce.number().positive("Rate must be positive") }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail(p.error.issues[0].message);
  try {
    new Intl.NumberFormat("en", { style: "currency", currency: p.data.currency });
  } catch {
    return fail("Unknown currency code.");
  }
  await db.exchangeRate.upsert({
    where: { workspaceId_currency: { workspaceId, currency: p.data.currency } },
    create: { workspaceId, currency: p.data.currency, perUsd: p.data.perUsd },
    update: { perUsd: p.data.perUsd },
  });
  refresh();
  return ok();
}

/** Pull current reference rates (European Central Bank via frankfurter.app). Existing expenses keep the rate they were entered at. */
export async function refreshRates(): Promise<{ ok: boolean; updated?: number; error?: string }> {
  const { workspaceId } = await requireWorkspace();
  try {
    const res = await fetch("https://api.frankfurter.app/latest?from=USD", { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok) return { ok: false, error: `Rate service answered ${res.status}` };
    const json = (await res.json()) as { rates: Record<string, number> };
    const existing = await db.exchangeRate.findMany({ where: { workspaceId }, select: { currency: true } });
    let updated = 0;
    for (const { currency } of existing) {
      const rate = json.rates[currency];
      if (rate) {
        await db.exchangeRate.update({ where: { workspaceId_currency: { workspaceId, currency } }, data: { perUsd: rate } });
        updated++;
      }
    }
    refresh();
    return { ok: true, updated };
  } catch {
    return { ok: false, error: "Couldn't reach the rate service. Edit rates by hand below." };
  }
}
