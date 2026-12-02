import { requireWorkspace } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getCountries } from "@/lib/server/queries";
import { PageHeader } from "@/components/shell/page-header";
import { BUDGET_CATEGORIES, byCategory, forecastTotal, monthlyTotals, type BudgetCategory } from "@/lib/domain/money";
import { yearStart, yearEnd } from "@/lib/bootstrap";
import { BudgetDashboard } from "./dashboard";

export const metadata = { title: "Budget · The World Is Ours" };

export default async function BudgetPage() {
  const { workspaceId } = await requireWorkspace();
  const [budget, expenses, rates, members, countries, ws] = await Promise.all([
    db.budget.findUniqueOrThrow({ where: { workspaceId }, include: { allocations: true } }),
    db.expense.findMany({ where: { workspaceId }, orderBy: [{ date: "desc" }, { createdAt: "desc" }], include: { country: { select: { iso3: true, name: true, flag: true } }, paidBy: { select: { id: true, name: true } } } }),
    db.exchangeRate.findMany({ where: { workspaceId }, orderBy: { currency: "asc" } }),
    db.user.findMany({ where: { workspaceId }, select: { id: true, name: true }, orderBy: { createdAt: "asc" } }),
    getCountries(),
    db.coupleWorkspace.findUniqueOrThrow({ where: { id: workspaceId }, select: { startDate: true, endDate: true } }),
  ]);
  const ex = expenses.map((e) => ({ date: e.date, amountUsdCents: e.amountUsdCents, category: e.category as BudgetCategory }));
  const target = Number(budget.targetCents);
  const plannedMonthly = Math.round(target / 120);
  const fc = forecastTotal({ expenses: ex, start: ws.startDate, end: ws.endDate, today: new Date(), plannedMonthlyCents: plannedMonthly });
  const actualByCat = byCategory(ex);
  const plannedByCat = Object.fromEntries(BUDGET_CATEGORIES.map((c) => [c, Number(budget.allocations.find((a) => a.category === c)?.plannedCents ?? 0)])) as Record<BudgetCategory, number>;

  const years = [
    { label: "Before departure", cents: ex.filter((e) => e.date < ws.startDate).reduce((s, e) => s + e.amountUsdCents, 0), planned: 0 },
    ...Array.from({ length: 10 }, (_, i) => ({
      label: `Year ${i + 1}`,
      cents: ex.filter((e) => e.date >= yearStart(i + 1) && e.date <= yearEnd(i + 1)).reduce((s, e) => s + e.amountUsdCents, 0),
      planned: Math.round(target / 10),
    })),
  ];
  const perCountry = new Map<string, { name: string; flag: string; cents: number }>();
  for (const e of expenses) {
    if (!e.country) continue;
    const v = perCountry.get(e.country.iso3) ?? { name: e.country.name, flag: e.country.flag, cents: 0 };
    v.cents += e.amountUsdCents;
    perCountry.set(e.country.iso3, v);
  }
  const perPerson = members.map((m) => ({
    name: m.name,
    paid: expenses.filter((e) => e.paidById === m.id).reduce((s, e) => s + e.amountUsdCents, 0),
    personal: expenses.filter((e) => e.paidById === m.id && e.split === "PERSONAL").reduce((s, e) => s + e.amountUsdCents, 0),
  }));
  const sharedTotal = expenses.filter((e) => e.split === "SHARED").reduce((s, e) => s + e.amountUsdCents, 0);

  return (
    <>
      <PageHeader eyebrow="For two · in USD" title="Travel Finances" intro="Plan, track and forecast ten years of spending. Every figure here is editable." />
      <BudgetDashboard
        budget={{ min: Number(budget.totalMinCents), max: Number(budget.totalMaxCents), target, plannedMonthly }}
        planned={plannedByCat}
        actual={actualByCat}
        forecast={fc}
        monthly={monthlyTotals(ex).slice(-24)}
        years={years}
        perCountry={[...perCountry.values()].sort((a, b) => b.cents - a.cents)}
        perPerson={perPerson}
        sharedTotal={sharedTotal}
        members={members}
        countries={countries.map((c) => ({ iso3: c.iso3, name: c.name, flag: c.flag }))}
        rates={rates.map((r) => ({ currency: r.currency, perUsd: Number(r.perUsd), updatedAt: r.updatedAt.toISOString() }))}
        expenses={expenses.map((e) => ({
          id: e.id, date: e.date.toISOString().slice(0, 10), description: e.description, category: e.category as BudgetCategory, amountMinor: e.amountMinor,
          currency: e.currency, usdCents: e.amountUsdCents, country: e.country, paidBy: e.paidBy, split: e.split,
        }))}
      />
    </>
  );
}
